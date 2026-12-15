import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.24668';

// Qwen3-235B-A22B variant (original vs 2507 Instruct/Thinking) is not specified in paper.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B (variant unspecified)',
};

export default {
  benchmark: 'interactcomp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from InteractComp (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Answer accuracy (%) across 210 ambiguous web search questions on InteractComp (Answer+Search+Interact main setting) from Table 1, with whole-run cost in USD and average conversation rounds, interaction rate, and calibration error in stats.',
  costPer: 'run',
  stats: {
    rounds: { name: 'Average Conversation Rounds', unit: 'count' },
    interactRate: { name: 'Interaction Action Rate', unit: '%' },
    calibrationError: { name: 'Calibration Error', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /InteractComp/i.test(x.caption),
    );
    if (!t) throw new Error('interactcomp: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:open weights|proprietary)/i.test(raw)) continue;

      const rounds = firstNum(r[1]);
      const ir = firstNum(r[2]);
      const acc = firstNum(r[3]);
      const ce = firstNum(r[4]);
      const cost = firstNum(r[5]);
      if (acc === undefined) continue;

      const metrics: Record<string, number> = {};
      if (rounds !== undefined) metrics.rounds = round(rounds, 2);
      if (ir !== undefined) metrics.interactRate = round(ir, 2);
      if (ce !== undefined) metrics.calibrationError = round(ce, 2);

      const row: LeaderboardRow = {
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(acc, 2),
        metrics,
      };
      if (cost !== undefined) row.cost = round(cost, 2);
      rows.push(row);
    }

    if (rows.length < 15) throw new Error(`interactcomp: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
