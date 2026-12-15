import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxSpanTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.24239';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  // Exact snapshots verified from Table 5 (Appendix A.1)
  if (s === 'O3') return 'o3';
  if (s === 'GPT-4.1') return 'GPT-4.1';
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini-2.5-Pro');
  if (s === 'Claude-3-7-Sonnet') return 'Claude-3.7-Sonnet';
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1-0120';
  if (s === 'DeepSeek-V3') return 'DeepSeek-V3-0324';
  if (s === 'Doubao-1-5-Pro') return 'Doubao-1.5-pro';
  if (s === 'Doubao-1-5-Lite') return 'Doubao-1.5-Lite';
  if (s === 'Doubao-1-5-Thinking-Pro') return 'Doubao-1.5-Thinking-Pro';
  if (s === 'Doubao-Seed-1-6-Thinking') return 'Doubao-Seed-1.6-Thinking';
  if (s === 'Qwen3-235B-A22B') return 'Qwen3-235B-A22B-0514';
  if (s === 'Qwen3-8B') return 'Qwen3-8B';
  if (s === 'Seed-Coder-8B-Instruct') return 'Seed-Coder-8B-Instruct';
  return s;
}

export default {
  benchmark: 'chessarena',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChessArena (arXiv:${ARXIV}, Table 13), licensed under CC BY 4.0.`,
  stats: {
    rd: { name: 'Rating Deviation', unit: 'elo', better: 'lower' },
    games: { name: 'Games Played', unit: 'count' },
  },
  headline:
    'Glicko chess ratings (Elo scale) with 95% confidence intervals from the complete leaderboard in Table 13 of ChessArena (arXiv:2509.24239), with Rating Deviation and games played in stats and play mode plus legal-move availability in setting. Higher is better. Maia-1100 and Random Player baselines are excluded, snapshots follow Table 5, undated GPT-4o and Gemini 2.5 Pro are guarded, and chess-trained checkpoints remain separate from base models.',
  aliases: {
    o3: 'o3',
    'GPT-4.1': 'gpt-4-1',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'DeepSeek-R1-0120': 'deepseek-r1',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Doubao-1.5-pro': 'doubao-1-5-pro',
    'Doubao-Seed-1.6-Thinking': 'seed-1-6-thinking',
    'Qwen3-235B-A22B-0514': 'qwen3-235b-a22b',
    'Qwen3-8B': 'qwen3-8b',
    'Seed-Coder-8B-Instruct': 'seed-coder-8b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t = tables.find(
      (tbl) => /Table 13:/i.test(tbl.caption) && /Whole Rating Leaderboard/i.test(tbl.caption),
    );
    if (!t) throw new Error('chessarena: Table 13 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 8) continue;
      const rawModel = cleanLtxCell(r[1]);
      if (!rawModel || /^(Maia-1100|Random Player)$/i.test(rawModel)) continue;
      const mode = cleanLtxCell(r[2]);
      const legal = cleanLtxCell(r[3]);
      const rating = firstNum(r[4]);
      const rd = firstNum(r[5]);
      const games = firstNum(r[7]);
      if (rating === undefined || rd === undefined || games === undefined) continue;

      const setting = `${mode}, ${legal === '✓' ? 'legal moves shown' : 'no legal moves'}`;
      const row: LeaderboardRow = {
        model: mapModel(rawModel),
        setting,
        score: rating,
        metrics: { rd, games },
      };
      const im = cleanLtxCell(r[6]).match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
      if (im) {
        row.low = Number(im[1]);
        row.high = Number(im[2]);
      }
      rows.push(row);
    }
    if (rows.length !== 35) throw new Error(`chessarena: expected 35 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
