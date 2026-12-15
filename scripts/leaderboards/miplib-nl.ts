import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2602.10450';

function mapEntry(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (s === 'DeepSeek-V3.2-685B') return { model: 'DeepSeek-V3.2', setting: 'non-thinking' };
  if (s === 'DeepSeek-V3.2-Think-685B') return { model: 'DeepSeek-V3.2', setting: 'thinking' };
  // Paper submitted Feb 2026 (after Qwen3-Max-2026-01-23); bare Qwen3-Max does not specify snapshot.
  if (s === 'Qwen3-Max (No-Thinking)') return { model: 'Qwen3-Max (undated)', setting: 'non-thinking' };
  if (s === 'Qwen3-Max-Preview (Thinking)') return { model: 'Qwen3-Max-Preview', setting: 'thinking' };
  if (s === 'Claude-Sonnet-4.5 (No-Thinking)') return { model: 'Claude Sonnet 4.5', setting: 'non-thinking' };
  if (s === 'Claude-Sonnet-4.5 (Thinking)') return { model: 'Claude Sonnet 4.5', setting: 'thinking' };
  if (s === 'Gemini-3-Pro-Preview') return { model: 'Gemini 3 Pro' };
  if (s === 'GPT-5.1') return { model: 'GPT-5.1' };
  if (s === 'GPT-5.1-CodeX') return { model: 'GPT-5.1 Codex' };
  return { model: s };
}

export default {
  benchmark: 'miplib-nl',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIPLIB-NL (arXiv:${ARXIV}, Table 1), licensed under CC BY-NC-SA 4.0.`,
  headline:
    'Pass@1 exact solution accuracy (%) on MIPLIB-NL under direct prompting and specialist optimization fine-tunes in Table 1 of arXiv:2602.10450. Higher is better. Average summary row is excluded, undated Qwen3-Max is guarded, and OptMATH, SIRL, and ORLM fine-tunes stay separate from base catalog models.',
  aliases: {
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Qwen3-Max-Preview': 'qwen3-max-preview',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Gemini 3 Pro': 'gemini-3-pro',
    'GPT-5.1': 'gpt-5-1',
    'GPT-5.1 Codex': 'gpt-5-1-codex',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find((tbl) => tbl.rows.some((r) => /MIPLIB-NL/i.test(r.join(' '))));
    if (!t) throw new Error('miplib-nl: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 13) continue;
      const raw = cleanLtxCell(r[1]);
      if (!raw || /^Avg$/i.test(raw)) continue;
      const score = firstNum(r[12]);
      if (score === undefined) continue;
      const { model, setting } = mapEntry(raw);
      rows.push({ model, ...(setting ? { setting } : {}), score });
    }
    if (rows.length !== 14) throw new Error(`miplib-nl: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
