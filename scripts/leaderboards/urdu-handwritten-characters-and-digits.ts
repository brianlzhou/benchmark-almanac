// Urdu Handwritten Characters and Digits evaluates offline recognition across 40 handwritten Urdu characters and 10 digits from 900 writers.
// Table 5 on page 11 of the PDF reports overall Digits/Characters test accuracy (%) along with Digits-only and Characters-only splits for 4 deep models (2-layer and 3-layer Autoencoder and CNN).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/pdf/1912.07943';

const board: Leaderboard = {
  benchmark: 'urdu-handwritten-characters-and-digits',
  static: 'paper',
  url: 'https://arxiv.org/abs/1912.07943',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1912.07943 with robots.txt allowing PDF access.',
  parts: {
    digits: { name: 'Digits (1 to 9)', unit: '%', better: 'higher' },
    characters: { name: 'Characters (40 classes)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Table 5.') && /auto-encoder and CNN/i.test(p));
    if (!page) throw new Error('Urdu Handwritten Table 5 not found');

    const start = page.indexOf('Table 5.');
    const slice = page.slice(start, start + 1400);
    const pctLine = (re: RegExp) => {
      const m = slice.match(re);
      if (!m) return undefined;
      return [...m[1].matchAll(/(\d+(?:\.\d+)?)%/g)].map((x) => num(x[1])!);
    };
    const digits = pctLine(/Digits\s+([\d.%\s]+?)\n\s*\(1/);
    const chars = pctLine(/Characters\s+([\d.%\s]+?)\n/);
    const overall = pctLine(/Digits\/\s*\n\s*([\d.%\s]+?)\n\s*Characters/);
    if (!digits || !chars || !overall || digits.length < 6 || chars.length < 6 || overall.length < 6) {
      throw new Error('Urdu Handwritten Table 5 values changed');
    }

    // Columns per row: [2-layer AE acc, 2-layer CNN acc, 2-layer AE err, 2-layer CNN err, 3-layer AE acc, 3-layer CNN acc, ...]
    const models: [string, number][] = [
      ['Autoencoder (2-layer)', 0],
      ['CNN (2-layer)', 1],
      ['Autoencoder (3-layer)', 4],
      ['CNN (3-layer)', 5],
    ];
    const rows: LeaderboardRow[] = models.map(([model, idx]) => ({
      model,
      score: overall[idx],
      metrics: { digits: digits[idx], characters: chars[idx] },
    }));
    return checked(rows, 4);
  },
};

export default board;
