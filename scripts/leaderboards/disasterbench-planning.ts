import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.27957';

// Table 4 lists OpenRouter IDs accessed in Mar-Apr 2026. Rolling qwen/qwen3-max,
// qwen/qwen3-max-thinking (not in catalog), and undated ministral-8b/3b are guarded.
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-Max$/i.test(s)) return 'Qwen3-Max (snapshot unspecified)';
  if (/^Qwen3-Max-Thinking$/i.test(s)) return 'Qwen3-Max-Thinking (not in catalog)';
  if (/^Ministral-8B$/i.test(s)) return 'Ministral-8B (version unspecified)';
  if (/^Ministral-3B$/i.test(s)) return 'Ministral-3B (version unspecified)';
  return guardSnapshot(s);
}

const METHODS: [string, number, number][] = [
  ['DP', 2, 3],
  ['CoT', 4, 5],
  ['ToT', 6, 7],
  ['RAP', 8, 9],
  ['ReAct', 10, 11],
];

export default {
  benchmark: 'disasterbench-planning',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DisasterBench (arXiv:${ARXIV}) HTML Table 17 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Exact-match plan accuracy (EM, %) across all 233 disaster-response workflow planning tasks for 14 LLMs under five planning methods (DP, CoT, ToT, RAP, ReAct) from Table 17, with Tool Accuracy in stats.',
  aliases: {
    'Gemini 3.1 Pro Preview': 'gemini-3-1-pro',
    'GPT-5.4': 'gpt-5-4',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Gemma-4-31B': 'gemma-4-31b-it',
    'Llama-3.3-70B': 'llama-3-3-70b-instruct',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Ministral-14B': 'ministral-3-14b',
  },
  stats: {
    toolAccuracy: { name: 'Tool Selection Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 17\b/i.test(x.caption) && /Tool Accuracy/i.test(x.caption) && /DisasterBench/i.test(x.caption),
    );
    if (!t) throw new Error('disasterbench-planning: Table 17 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const model = normalizeModel(raw);

      for (const [method, aIdx, emIdx] of METHODS) {
        const em = firstNum(r[emIdx]);
        if (em === undefined) continue;
        const a = firstNum(r[aIdx]);
        const metrics: Record<string, number> = {};
        if (a !== undefined) metrics.toolAccuracy = round(a, 2);
        rows.push({
          model,
          setting: method,
          score: round(em, 2),
          metrics,
        });
      }
    }

    if (rows.length < 70) throw new Error(`disasterbench-planning: expected 70 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
