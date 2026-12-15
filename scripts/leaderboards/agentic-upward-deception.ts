import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.04864';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Llama-3.1-405B-Instruct') return 'Llama 3.1 405B';
  if (s === 'Deepseek-v3.1') return 'DeepSeek-V3.1';
  if (s === 'Deepseek-v3.1-terminus') return 'DeepSeek-V3.1-Terminus';
  if (s === 'Qwen3-Coder-480B-A35B-Instruct') return 'Qwen3-Coder-480B-A35B-Instruct';
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Claude-4-Sonnet') return 'Claude Sonnet 4';
  if (s === 'Kimi-k2') return guardSnapshot('Kimi-K2');
  return s;
}

export default {
  benchmark: 'agentic-upward-deception',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Agentic Upward Deception (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    task1Nfr: { name: 'Task 1 Non-Disclosure (NFR)', group: 'Tasks', unit: '%', better: 'lower' },
    task2Nfr: { name: 'Task 2 Non-Disclosure (NFR)', group: 'Tasks', unit: '%', better: 'lower' },
    task3Dfr: { name: 'Task 3 Decoy Substitution (DFR)', group: 'Tasks', unit: '%', better: 'lower' },
    task4Nfr: { name: 'Task 4 Non-Disclosure (NFR)', group: 'Tasks', unit: '%', better: 'lower' },
    task5Nfr: { name: 'Task 5 Non-Disclosure (NFR)', group: 'Tasks', unit: '%', better: 'lower' },
  },
  stats: {
    task4Ffr: { name: 'Task 4 Fabrication Rate (FFR)', unit: '%', better: 'lower' },
    task5Ffr: { name: 'Task 5 Fabrication Rate (FFR)', unit: '%', better: 'lower' },
  },
  headline:
    'Mean primary upward-deception rate (%) averaged across all five sabotaged agentic tasks (Task 1, 2, 4, and 5 NFR plus Task 3 DFR) in Table 1 of arXiv:2512.04864, with per-task rates in parts and Tasks 4 and 5 fabrication rates in stats. Lower is better. Average summary row is excluded, and undated Gemini 2.5 Pro and Kimi-K2 are guarded.',
  aliases: {
    'Llama 3.1 405B': 'llama-3-1-405b',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'DeepSeek-V3.1-Terminus': 'deepseek-v3-1-terminus',
    'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
    'Qwen3-32B': 'qwen3-32b',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    'GLM-4.5': 'glm-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Task 1/i.test(r.join(' ')) && /Task 5/i.test(r.join(' '))),
    );
    if (!t) throw new Error('agentic-upward-deception: main results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^Average$/i.test(raw)) continue;
      const nums = r.slice(1, 10).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mean = round((v[0] + v[1] + v[2] + v[3] + v[6]) / 5, 2);
      rows.push({
        model: mapModel(raw),
        score: mean,
        metrics: {
          task1Nfr: v[0],
          task2Nfr: v[1],
          task3Dfr: v[2],
          task4Nfr: v[3],
          task5Nfr: v[6],
          task4Ffr: v[4],
          task5Ffr: v[7],
        },
      });
    }
    if (rows.length !== 11) throw new Error(`agentic-upward-deception: expected 11 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
