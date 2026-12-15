import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2602.01714';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'claude-sonnet-4-20250514') return 'Claude Sonnet 4';
  if (s === 'gemini-2.0-flash') return guardSnapshot('Gemini 2.0 Flash');
  if (s === 'gpt-4.1') return 'GPT-4.1';
  if (s === 'gpt-5') return 'GPT-5';
  if (s === 'gpt-o3') return 'o3';
  if (s === 'deepseek-chat-v3-0324') return 'DeepSeek-V3-0324';
  if (s === 'qwen-plus') return guardSnapshot('Qwen-Plus');
  if (s === 'llama-3.3-70b-instruct') return 'Llama 3.3 70B';
  if (s === 'llama-3.1-8b-instruct') return 'Llama 3.1 8B';
  return s;
}

export default {
  benchmark: 'medarabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedAraBench (arXiv:${ARXIV}, Table 4), licensed under CC BY-NC-ND 4.0.`,
  headline:
    'Overall multiple-choice medical QA accuracy (%) across 16 models on MedAraBench in Table 4 of arXiv:2602.01714 (paper reports 0 to 1 proportions, scaled by 100). Higher is better. Undated gemini-2.0-flash and qwen-plus API checkpoints are guarded.',
  aliases: {
    'Claude Sonnet 4': 'claude-sonnet-4',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    o3: 'o3',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Llama 3.3 70B': 'llama-3-3-70b',
    'Llama 3.1 8B': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /claude-sonnet-4-20250514/i.test(r.join(' ')) && /Overall Accuracy/i.test(tbl.rows[0]?.join(' ') ?? '')),
    );
    if (!t) throw new Error('medarabench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 6) continue;
      const raw = cleanLtxCell(r[2]);
      const acc = firstNum(r[5]);
      if (!raw || acc === undefined) continue;
      rows.push({
        model: mapModel(raw),
        score: round(acc * 100, 1),
      });
    }
    if (rows.length !== 16) throw new Error(`medarabench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
