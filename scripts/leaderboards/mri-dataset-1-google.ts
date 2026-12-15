// Google MedGemma MRI Dataset 1: 3D radiology classification macro accuracy from the MedGemma 1.5 model card.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://developers.google.com/health-ai-developer-foundations/medgemma/model-card-v1.5';

const board: Leaderboard = {
  benchmark: 'mri-dataset-1-google',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (MRI Dataset 1 macro accuracy table)`,
  terms: 'Public Google Health AI Developer Foundations model card. Benchmark Almanac credits Google and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text.startsWith('MRI Dataset 1')));
    const r = t?.find((row) => row[0]?.text.startsWith('MRI Dataset 1'));
    if (!t || !r) throw new Error('MRI Dataset 1 row missing');
    const models = t[0].slice(2).map((c) => c.text.trim());
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const score = num(r[i + 2]?.text);
      if (models[i] && score !== undefined) rows.push({ model: models[i], score });
    }
    if (!rows.length) throw new Error('MRI Dataset 1 scores missing');
    return rows;
  },
};

export default board;
