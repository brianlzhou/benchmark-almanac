// TimE (arXiv:2505.12891, Table 12): temporal reasoning benchmark across 11 Level-1, Level-2, and
// Level-3 temporal tasks on full TimE-Wiki covering 21 vanilla and test-time-scaled models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.12891';
const r2 = (v: number) => Math.round(v * 100) / 100;

const PARTS: [string, string, number][] = [
  ['extract', 'L1 Extract', 1],
  ['location', 'L1 Location', 2],
  ['computation', 'L1 Computation', 3],
  ['durationCompare', 'L1 Duration Compare', 4],
  ['orderCompare', 'L1 Order Compare', 5],
  ['explicitReasoning', 'L2 Explicit Reasoning', 6],
  ['orderReasoning', 'L2 Order Reasoning', 7],
  ['relativeReasoning', 'L2 Relative Reasoning', 8],
  ['cotemporal', 'L3 Co-temporal', 9],
  ['timeline', 'L3 Timeline', 10],
  ['counterfactual', 'L3 Counterfactual', 11],
];

// Distinguish base checkpoints from their Instruct counterparts in the same table so they do not merge.
const BASE_RENAME: Record<string, string> = {
  'Llama-3.1-70B': 'Llama-3.1-70B (Base)',
  'Qwen2.5-3B': 'Qwen2.5-3B (Base)',
  'Qwen2.5-7B': 'Qwen2.5-7B (Base)',
  'Qwen2.5-14B': 'Qwen2.5-14B (Base)',
  'Qwen2.5-32B': 'Qwen2.5-32B (Base)',
  'Qwen2.5-72B': 'Qwen2.5-72B (Base)',
};

const board: Leaderboard = {
  benchmark: 'time',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.12891',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean score (%) across all 11 full TimE-Wiki temporal reasoning tasks from Table 12.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  aliases: {
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen2.5-14B-Instruct-1M': 'qwen2-5-14b-instruct-1m',
    'QwQ-32B': 'qwq-32b',
    'Deepseek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'Deepseek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'Deepseek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'Deepseek-R1-Distill-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'Deepseek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 24 &&
          t[0]?.length === 12 &&
          t[1]?.[1] === 'Extract' &&
          t[1]?.[11] === 'Counterf.' &&
          t.some((r) => r[0] === 'Llama-3.1-70B-Instruct'),
      );
    if (!tbl) throw new Error('TimE Table 12 (TimE-Wiki) not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r[0] === r[1]) continue;
      const raw = (r[0] ?? '').trim();
      const vals = PARTS.map(([, , idx]) => num(r[idx]));
      if (!raw || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      PARTS.forEach(([k], i) => { metrics[k] = nums[i]; });
      rows.push({
        model: BASE_RENAME[raw] ?? raw,
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 21);
  },
};

export default board;
