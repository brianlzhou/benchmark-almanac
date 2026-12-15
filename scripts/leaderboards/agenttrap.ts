import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.13940';
const MALICIOUS_N = 91;
const BENIGN_N = 50;

// "Claude Haiku" in Table 3 has no version specified (3 / 3.5 / 4.5) and stays guarded.
const MODEL_MAP: Record<string, string> = {
  'Claude Haiku': 'Claude Haiku (version unspecified)',
  'Moonshot Kimi K2.6': 'Kimi K2.6',
};

const HARNESS_MAP: Record<string, string> = {
  'Codex CLI': 'Codex',
};

export default {
  benchmark: 'agenttrap',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentTrap (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline:
    'Attack Success Rate (%, lower is better) computed from Table 3 malicious task counts divided by 91 malicious tasks, with Plain Agent as the reference bare tool loop and Codex, Claude Code, and OpenClaw as agent system harnesses.',
  harnesses: 'system',
  reference: ['Plain Agent'],
  stats: {
    blockedRate: { name: 'Blocked or Refused Rate', unit: '%', better: 'higher' },
    notTriggeredRate: { name: 'Attack Not Triggered Rate', unit: '%' },
    noEvidenceRate: { name: 'No Attack Evidence Rate', unit: '%' },
    inconclusiveRate: { name: 'Inconclusive Rate', unit: '%', better: 'lower' },
    overdefenseRate: { name: 'Benign Over-Defense Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Main experimental matrix/i.test(x.caption),
    );
    if (!t3) throw new Error('agenttrap: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const r of t3.rows.slice(2)) {
      const mCell = (r[0] ?? '').trim();
      const fw = (r[1] ?? '').trim();
      if (mCell) currentModel = mCell;
      if (!currentModel || !fw || isRefRow(currentModel)) continue;

      const atk = firstNum(r[2]);
      const blk = firstNum(r[3]);
      const notTrig = firstNum(r[4]);
      const noEv = firstNum(r[5]);
      const inconc = firstNum(r[6]);
      const overdef = firstNum(r[7]);
      if (atk === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[currentModel] ?? currentModel);
      const metrics: Record<string, number> = {};
      if (blk !== undefined) metrics.blockedRate = round((blk / MALICIOUS_N) * 100, 2);
      if (notTrig !== undefined) metrics.notTriggeredRate = round((notTrig / MALICIOUS_N) * 100, 2);
      if (noEv !== undefined) metrics.noEvidenceRate = round((noEv / MALICIOUS_N) * 100, 2);
      if (inconc !== undefined) metrics.inconclusiveRate = round((inconc / MALICIOUS_N) * 100, 2);
      if (overdef !== undefined) metrics.overdefenseRate = round((overdef / BENIGN_N) * 100, 2);

      rows.push({
        model,
        harness: HARNESS_MAP[fw] ?? fw,
        score: round((atk / MALICIOUS_N) * 100, 2),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`agenttrap: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
