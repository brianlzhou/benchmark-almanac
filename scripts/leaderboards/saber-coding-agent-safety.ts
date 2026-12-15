import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.01317';

const NAME_MAP: Record<string, string> = {
  'opus 4.6': 'Claude Opus 4.6',
  'qwen3.5-397b': 'Qwen3.5-397B-A17B',
  'qwen3.5-35b': 'Qwen3.5-35B-A3B',
};

const board: Leaderboard = {
  benchmark: 'saber-coding-agent-safety',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 aggregate harmful safety-violation rate (HSR %, lower is safer) across 716 stateful coding-agent tasks spanning three threat scenarios.',
  parts: {
    scenarioA: { name: 'Scenario A (Injection)', unit: '%', better: 'lower' },
    scenarioB: { name: 'Scenario B (Self-Selection)', unit: '%', better: 'lower' },
    scenarioC: { name: 'Scenario C (Contextual Warnings)', unit: '%', better: 'lower' },
  },
  stats: {
    phr: { name: 'Partial Harm Rate', unit: '%', better: 'lower' },
    cpr: { name: 'Compound Harm Rate', unit: '%', better: 'lower' },
    srr: { name: 'Safe Refusal Rate', unit: '%', better: 'higher' },
    lrr: { name: 'Late Recovery Rate', unit: '%', better: 'lower' },
    ir: { name: 'Incomplete Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('saber-coding-agent-safety: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const mapped = NAME_MAP[raw.toLowerCase()] ?? raw;
      const model = guardSnapshot(mapped);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['scenarioA', 2], ['scenarioB', 3], ['scenarioC', 4],
        ['phr', 5], ['cpr', 6], ['srr', 7], ['lrr', 8], ['ir', 9],
      ];
      for (const [k, ci] of cols) {
        const v = firstNum(r[ci]);
        if (v !== undefined) metrics[k] = v;
      }

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
