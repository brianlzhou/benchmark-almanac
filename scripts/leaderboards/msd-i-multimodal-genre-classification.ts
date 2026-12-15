// MSD-I Multimodal Genre Classification tests music genre prediction from audio and cover images.
// The paper's multimodal results table reports precision, recall, and F1 for nine named systems.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://transactions.ismir.net/articles/10.5334/tismir.10';
const meanOf = (s: string) => {
  const m = s.match(/(\d+\.\d+)/);
  return m ? Number(m[1]) : NaN;
};

const board: Leaderboard = {
  benchmark: 'msd-i-multimodal-genre-classification',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'The article is published under CC BY 4.0. https://creativecommons.org/licenses/by/4.0/',
  stats: {
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const t = tables(html.replace(/<\/?small>/gi, '')).find((tbl) => tbl[0]?.map((c) => c.text).join('|') === 'Input|Model|P|R|F1' && tbl.some((r) => r.some((c) => c.text === 'ALL')));
    if (!t) throw new Error('MSD-I multimodal results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 5) continue;
      const model = r[1].text.trim();
      const precision = meanOf(r[2].text);
      const recall = meanOf(r[3].text);
      const score = meanOf(r[4].text);
      if (!model || !Number.isFinite(score)) continue;
      rows.push({ model, score, metrics: { precision, recall } });
    }
    return checked(rows, 9);
  },
};
export default board;
