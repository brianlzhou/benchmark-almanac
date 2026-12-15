// GuessWhat?! tests visual object discovery through yes/no dialogue grounded in COCO images.
// Table 3 on page 7 reports train, validation and test classification error for four guesser models, converted to test accuracy (100 - error).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/1611.08481';
const r1 = (v: number) => Math.round(v * 10) / 10;

const board: Leaderboard = {
  benchmark: 'guesswhat',
  static: 'paper',
  url: 'https://arxiv.org/abs/1611.08481',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1611.08481 with robots.txt allowing PDF access.',
  stats: {
    valAcc: { name: 'Validation accuracy', unit: '%', better: 'higher' },
    testErr: { name: 'Test classification error', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 3: Classification errors for the guesser baselines'));
    if (!page) throw new Error('GuessWhat?! Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const line of page.split(/\r?\n/)) {
      const m = line.match(/\b(LSTM\+VGG|HRED\+VGG|LSTM|HRED)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/);
      if (!m) continue;
      const valErr = Number(m[3]);
      const testErr = Number(m[4]);
      rows.push({
        model: m[1],
        setting: 'Guesser (human dialogue)',
        score: r1(100 - testErr),
        metrics: { valAcc: r1(100 - valErr), testErr },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
