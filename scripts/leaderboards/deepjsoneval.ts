import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25922';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini 2.5 Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Qwen3 235B A22B') return 'Qwen3-235B-A22B (snapshot unspecified)';
  if (s === 'Qwen3 30B A3B') return 'Qwen3-30B-A3B (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'deepjsoneval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DeepJSONEval (arXiv:${ARXIV}, Table 2), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    overallSyntax: { name: 'Overall Syntax', group: 'Overall', unit: '%', better: 'higher' },
    overallStrict: { name: 'Overall Strict', group: 'Overall', unit: '%', better: 'higher' },
    medSyntax: { name: 'Medium Syntax', group: 'Medium', unit: '%', better: 'higher' },
    medKey: { name: 'Medium Key', group: 'Medium', unit: '%', better: 'higher' },
    medStrict: { name: 'Medium Strict', group: 'Medium', unit: '%', better: 'higher' },
    hardSyntax: { name: 'Hard Syntax', group: 'Hard', unit: '%', better: 'higher' },
    hardKey: { name: 'Hard Key', group: 'Hard', unit: '%', better: 'higher' },
    hardStrict: { name: 'Hard Strict', group: 'Hard', unit: '%', better: 'higher' },
  },
  headline:
    'Overall hierarchical Key matching score (%) from Table 2 of DeepJSONEval (arXiv:2509.25922), matching the table ranking order and Table 3 validation metric, with Overall Syntax and Strict scores plus Medium and Hard breakdowns in parts. Higher is better. Undated Gemini 2.5 Pro, Qwen3 235B A22B, and Qwen3 30B A3B are guarded.',
  aliases: {
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Magistral Medium 2506': 'magistral-medium-1-0',
    'DeepSeek R1 0528': 'deepseek-r1-may-2025',
    'DeepSeek R1 Distill Llama 70B': 'deepseek-r1-distill-llama-70b',
    'Magistral Small 2506': 'magistral-small-1-0',
    'Llama 4 Maverick': 'llama-4-maverick',
    'Qwen3 14B': 'qwen3-14b',
    'Hunyuan A13B': 'hunyuan-a13b',
    'Qwen3 32B': 'qwen3-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Syntax') && r.includes('Strict')),
    );
    if (!t) throw new Error('deepjsoneval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const nums = r.slice(1, 10).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[1],
        metrics: {
          overallSyntax: v[0],
          overallStrict: v[2],
          medSyntax: v[3],
          medKey: v[4],
          medStrict: v[5],
          hardSyntax: v[6],
          hardKey: v[7],
          hardStrict: v[8],
        },
      });
    }
    if (rows.length !== 12) throw new Error(`deepjsoneval: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
