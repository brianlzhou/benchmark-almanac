// DeepGlobe 2018 Satellite Image Understanding Challenge (Road Extraction CodaLab competition 18467).
// Reads the full Validation phase leaderboard (phase 31633) from CodaLab.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const PAGE = 'https://competitions.codalab.org/competitions/18467';
const FEED = `${PAGE}/results/31633`;

const board: Leaderboard = {
  benchmark: 'deepglobe-2018-satellite-image-understanding-challenge',
  url: PAGE,
  feed: FEED,
  headline: 'DeepGlobe runs three separate tracks, so the headline uses the Road Extraction CodaLab leaderboard (mean IoU, 0 to 1).',
  terms: 'Public official competition results hosted by CodaLab. Results are credited to the DeepGlobe organizers.',
  stats: {
    duration: { name: 'Duration', note: 'The source reports zero for every entry and gives no unit.' },
    entries: { name: 'Entries', unit: 'count', note: 'Number of submissions made by this entrant.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(FEED)).find((rows) => rows.some((r) => r.some((c) => /Prediction score/i.test(c.text))));
    if (!t) throw new Error('DeepGlobe Road Extraction results table missing');
    const durationIndex = t.find(r => r.some(c => c.text === 'Duration'))?.findIndex(c => c.text === 'Duration') ?? -1;
    const rows: LeaderboardRow[] = [];
    for (const r of t) {
      if (r.length < 5) continue;
      if (!/^\d+$/.test(r[0]?.text.trim() ?? '')) continue;
      const user = r[1]?.text.trim();
      const score = num(r[4]?.text);
      if (!user || score === undefined) continue;
      const d = r[3]?.text.trim().match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
      const date = d ? `20${d[3]}-${d[1]}-${d[2]}` : undefined;
      const entries = num(r[2]?.text);
      const metrics: Record<string, number> = {};
      if (entries !== undefined && entries > 0) metrics.entries = entries;
      const duration = r[durationIndex]?.text.match(/^(\d+(?:\.\d+)?)\s*(?:\(\s*\d+\s*\))?$/);
      if (duration) metrics.duration = Number(duration[1]);
      rows.push({
        model: `CodaLab submission: ${user}`,
        submitter: user,
        score,
        setting: 'Road Extraction (Validation)',
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`DeepGlobe Road Extraction has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
