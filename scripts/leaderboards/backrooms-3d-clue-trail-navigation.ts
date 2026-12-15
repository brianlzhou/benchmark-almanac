// Backrooms: 3D Clue-Trail Navigation (Keeno Corp, Prime Intellect environment).
// Reads the results table from the environment package README (fraction of blind runs solved across 4 public levels).
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SLUG = 'jessicayjung/paprika3d-backrooms';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const frac = (s: string | undefined): { num: number; den: number; rate: number } | undefined => {
  const m = s?.match(/^(\d+)\s*\/\s*(\d+)/);
  if (!m) return undefined;
  const n = Number(m[1]);
  const d = Number(m[2]);
  return d > 0 ? { num: n, den: d, rate: n / d } : undefined;
};

const board: Leaderboard = {
  benchmark: 'backrooms-3d-clue-trail-navigation',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}`,
  feed: FEED,
  terms: 'Published by Keeno Corp on Prime Intellect Environments Hub under CC BY-NC 4.0.',
  parts: {
    clueTrail8: { name: 'clue-trail-8-public', group: 'Level', unit: 'score' },
    publicTrail12: { name: 'public-trail-12', group: 'Level', unit: 'score' },
    publicFaint16: { name: 'public-faint-16', group: 'Level', unit: 'score' },
    publicTimed12: { name: 'public-timed-12', group: 'Level', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const files = execFileSync('tar', ['-tzf', '-'], { input: archive, encoding: 'utf8' }).split(/\r?\n/);
    const readmePath = files.find((f) => /readme\.md$/i.test(f));
    if (!readmePath) throw new Error('Backrooms package README missing');
    const readme = execFileSync('tar', ['-xzOf', '-', readmePath], { input: archive, encoding: 'utf8' });
    const table = markdownTables(readme).find((t) => t[0]?.includes('clue-trail-8-public') && t[0]?.includes('Total'));
    if (!table) throw new Error('Backrooms results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const tot = frac(r[5]);
      if (!model || !tot) continue;
      const metrics: Record<string, number> = {};
      const l1 = frac(r[1]); if (l1) metrics.clueTrail8 = l1.rate;
      const l2 = frac(r[2]); if (l2) metrics.publicTrail12 = l2.rate;
      const l3 = frac(r[3]); if (l3) metrics.publicFaint16 = l3.rate;
      const l4 = frac(r[4]); if (l4) metrics.publicTimed12 = l4.rate;
      rows.push({
        model,
        score: tot.rate,
        trials: tot.den,
        setting: 'blind, computer tools only',
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
