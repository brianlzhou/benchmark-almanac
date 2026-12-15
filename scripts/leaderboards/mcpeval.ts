import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2507.12806';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'mcpeval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MCPEval (arXiv:2507.12806, Tables 4 and 6), licensed under CC BY 4.0.',
  parts: {
    trajectory: { name: 'Trajectory Score', group: 'Metrics', unit: '%', better: 'higher' },
    completion: { name: 'Completion Score', group: 'Metrics', unit: '%', better: 'higher' },
  },
  headline:
    'Overall LLM-judged MCP tool-use performance score (%) across 10 models in Table 6 of MCPEval (arXiv:2507.12806), scaled from 0 to 1 proportions to percentages with Trajectory and Completion scores in parts. Higher is better. Exact checkpoints follow Table 4 (Mistral-Small-3.2-24B-Instruct-2506, Qwen3-30B-A3B, Qwen3-32B, gpt-4.1-mini/nano-2025-04-14, gpt-4o-mini-2024-07-18, gpt-4o-2024-08-06, o3-mini-2025-01-31, o4-mini-2025-04-16, o3-2025-04-16).',
  aliases: {
    'Mistral-Small-24B': 'mistral-small-3-2',
    'Qwen3-30B-A3B': 'qwen3-30b-a3b',
    'Qwen3-32B': 'qwen3-32b',
    'GPT-4.1-mini': 'gpt-4-1-mini',
    'GPT-4o-mini': 'gpt-4o-mini',
    'GPT-4o': 'gpt-4o-aug-2024',
    'GPT-4.1-nano': 'gpt-4-1-nano',
    'O3-mini': 'o3-mini',
    'O4-mini': 'o4-mini',
    O3: 'o3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t6 = tables.find((t) => /Table 6:\s*Model performance rankings/i.test(t.caption));
    if (!t6) throw new Error('mcpeval: Table 6 not found');

    // Table 6 pairs the trajectory and completion means with their own
    // standard deviations. Neither describes an interval for Overall (LLM).
    const spread = (cell: string) => {
      const pair = cell.match(/^\d+(?:\.\d+)?\s*±\s*(\d+(?:\.\d+)?)$/);
      if (!pair) throw new Error('MCPEval Table 6 spread missing');
      return round(Number(pair[1]) * 100, 1);
    };
    const rows: LeaderboardRow[] = [];
    for (const r of t6.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      const traj = firstNum(r[1]);
      const comp = firstNum(r[2]);
      const overall = firstNum(r[3]);
      if (!name || traj === undefined || comp === undefined || overall === undefined) continue;
      rows.push({
        model: name,
        score: round(overall * 100, 1),
        metrics: {
          trajectory: round(traj * 100, 1),
          trajectoryStd: spread(r[1]),
          completion: round(comp * 100, 1),
          completionStd: spread(r[2]),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`mcpeval: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
