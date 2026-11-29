// HPS v2: Benchmarking Text-to-Image Generative Models (arXiv:2306.09341).
// Reads the original HPS v2.0 benchmark Markdown table (22 text-to-image models across four visual styles)
// from tgxs002/HPSv2 README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/tgxs002/HPSv2/master/README.md';

const board: Leaderboard = {
  benchmark: 'hps-v2',
  url: 'https://github.com/tgxs002/HPSv2',
  feed: FEED,
  terms: 'The HPS v2 authors publish the benchmark table under the Apache 2.0 license at https://github.com/tgxs002/HPSv2.',
  headline: 'Averaged Human Preference Score v2.0 across 3,200 prompts spanning animation, concept art, painting, and photography.',
  parts: {
    animation: { name: 'Animation', group: 'Style', unit: 'score' },
    conceptArt: { name: 'Concept art', group: 'Style', unit: 'score' },
    painting: { name: 'Painting', group: 'Style', unit: 'score' },
    photo: { name: 'Photo', group: 'Style', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Model\s*\|\s*Animation\s*\|\s*Concept-art\s*\|/i.test(l));
    if (start === -1) throw new Error('HPS v2 table header missing');
    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 6) continue;
      const model = cells[0].replace(/·/g, '-').trim();
      const avg = num(cells[5]);
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const anim = num(cells[1]);
      const concept = num(cells[2]);
      const paint = num(cells[3]);
      const photo = num(cells[4]);
      if (anim !== undefined) metrics.animation = anim;
      if (concept !== undefined) metrics.conceptArt = concept;
      if (paint !== undefined) metrics.painting = paint;
      if (photo !== undefined) metrics.photo = photo;
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length < 18) throw new Error(`HPS v2 expected at least 18 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
