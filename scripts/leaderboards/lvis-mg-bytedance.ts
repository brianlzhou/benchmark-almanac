import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2505.07062';

export default {
  benchmark: 'lvis-mg-bytedance',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/pdf/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 6 and Section 6.1.2 of arXiv:2505.07062 (ByteDance Seed Team, 2025).',
  headline: 'Multi-object grounding F1-score (%) on LVIS-MG from Table 6 of arXiv:2505.07062 (plus Grounding DINO-L reference reported in Section 6.1.2).',
  aliases: {
    'Seed1.5-VL': 'seed-1-5-vl',
    'Gemini 2.5 Pro (03-25)': 'gemini-2-5-pro-mar-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(`https://arxiv.org/pdf/${ARXIV}`);
    const rowMatch = txt.match(/LVIS-MG\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\*?/);
    if (!rowMatch) throw new Error('lvis-mg-bytedance: Table 6 LVIS-MG row not found in PDF');
    const seedThink = num(rowMatch[1]);
    const seedNonThink = num(rowMatch[2]);
    const gemini = num(rowMatch[3]);
    if (seedThink === undefined || seedNonThink === undefined || gemini === undefined) {
      throw new Error('lvis-mg-bytedance: failed parsing LVIS-MG scores');
    }
    const rows: LeaderboardRow[] = [
      { model: 'Seed1.5-VL', setting: 'non-thinking', score: seedNonThink },
      { model: 'Seed1.5-VL', setting: 'thinking', score: seedThink },
      { model: 'Gemini 2.5 Pro (03-25)', setting: 'thinking', score: gemini },
    ];
    const dinoMatch = txt.match(/Grounding DINO-L[\s\S]{0,80}?obtains\s+(\d+\.\d+)\s+F1-score/i);
    if (dinoMatch) {
      const dino = num(dinoMatch[1]);
      if (dino !== undefined) rows.push({ model: 'Grounding DINO-L', score: dino });
    }
    if (rows.length < 3) throw new Error(`lvis-mg-bytedance: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
