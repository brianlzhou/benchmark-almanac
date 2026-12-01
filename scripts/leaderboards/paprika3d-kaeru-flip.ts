// Paprika3D Kaeru Flip (Prime Intellect environment): browser rhythm game from pixels.
// The environment package README reports blind completions (out of 3 runs) and best hits (out of 86 notes) per model.
import { execFileSync } from 'node:child_process';
import type { Leaderboard } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SLUG = 'jessicayjung/paprika3d-kaeru-flip';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const board: Leaderboard = {
  benchmark: 'paprika3d-kaeru-flip',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}/evals`,
  feed: FEED,
  terms: 'Published on Prime Intellect Environments Hub under CC BY-NC 4.0 and Prime Intellect terms of service.',
  stats: {
    bestHits: { name: 'Best notes hit (of 86)', unit: 'count', better: 'higher' },
  },
  async fetch() {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const table = markdownTables(readme).find((t) => t[0]?.join('|') === 'Model|Fully solved|Best hits (of 86)');
    if (!table || table.length < 4) throw new Error('Paprika3D Kaeru Flip results table missing');
    return checked(
      table.slice(1).map(([model, solved, hits]) => {
        const m = solved?.match(/^(\d+)\/(\d+)$/);
        const bestHits = Number(hits);
        if (!model || !m || !Number.isFinite(bestHits)) throw new Error(`Invalid Paprika3D row: ${model}`);
        const num = Number(m[1]);
        const den = Number(m[2]);
        return {
          model,
          score: num / den,
          trials: den,
          setting: 'blind',
          metrics: { bestHits },
        };
      }),
      3,
    );
  },
};

export default board;
