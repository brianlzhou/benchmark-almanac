// BOBSL (BBC-Oxford British Sign Language Dataset) evaluates sign recognition, subtitle alignment and sign translation.
// Table 5 on page 12 compares three sign recognition baselines on SIGN-TEST using top-1 and top-5 accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2111.03635';

const board: Leaderboard = {
  benchmark: 'bbc-oxford-british-sign-language-dataset',
  static: 'paper',
  url: 'https://arxiv.org/abs/2111.03635',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2111.03635 with robots.txt allowing PDF access.',
  headline: 'The paper reports separate recognition, alignment and translation tasks without a combined score, so this is the per-instance top-1 sign recognition accuracy on SIGN-TEST from Table 5.',
  stats: {
    perInstanceTop5: { name: 'Per-instance top-5 accuracy', unit: '%', better: 'higher' },
    perClassTop1: { name: 'Per-class top-1 accuracy', unit: '%', better: 'higher' },
    perClassTop5: { name: 'Per-class top-5 accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('TABLE 5: Sign recognition on'));
    if (!page) throw new Error('BOBSL Table 5 not found');

    const rows: LeaderboardRow[] = [];
    const tablePart = page.slice(page.indexOf('TABLE 5:'));
    for (const line of tablePart.split(/\r?\n/)) {
      const m = line.match(/^\s*(2D Pose[^\s]*Sign|Flow-I3D|RGB-I3D)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      rows.push({
        model: m[1].replace(/→/, ' to '),
        setting: 'SIGN-TEST (2,281 signs)',
        score: Number(m[2]),
        metrics: {
          perInstanceTop5: Number(m[3]),
          perClassTop1: Number(m[4]),
          perClassTop5: Number(m[5]),
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
