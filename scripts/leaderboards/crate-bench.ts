// Crate Bench (Zanussbaum, Prime Intellect environment): album cover identification across 300 Discogs test covers.
// Reads both Closed-book and Open-book (web search) baseline tables from the environment package README (stored on 0-1 score scale).
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SLUG = 'zanussbaum/crate-bench';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const board: Leaderboard = {
  benchmark: 'crate-bench',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}`,
  feed: FEED,
  terms: 'Published on Prime Intellect Environments Hub; source attribution and Prime Intellect terms apply.',
  parts: {
    artistMatch: { name: 'Artist match', unit: 'score' },
    albumMatch: { name: 'Album match', unit: 'score' },
  },
  stats: {
    avgTurns: { name: 'Average turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const files = execFileSync('tar', ['-tzf', '-'], { input: archive, encoding: 'utf8' }).split(/\r?\n/);
    const readmePath = files.find((f) => /readme\.md$/i.test(f));
    if (!readmePath) throw new Error('Crate Bench package README missing');
    const readme = execFileSync('tar', ['-xzOf', '-', readmePath], { input: archive, encoding: 'utf8' });
    const tbls = markdownTables(readme).filter((t) => t[0]?.includes('Both Correct') && t[0]?.includes('Artist Match'));
    if (!tbls.length) throw new Error('Crate Bench baseline results tables missing');
    const rows: LeaderboardRow[] = [];
    for (const t of tbls) {
      const hasTurns = t[0].includes('Avg Turns');
      const setting = hasTurns ? 'open-book (web search)' : 'closed-book';
      for (const r of t.slice(1)) {
        const model = r[0]?.trim();
        const both = num(r[1]);
        if (!model || both === undefined) continue;
        const artist = num(r[2]);
        const album = num(r[3]);
        const turns = hasTurns ? num(r[4]) : undefined;
        const metrics: Record<string, number> = {};
        if (artist !== undefined) metrics.artistMatch = +(artist / 100).toFixed(4);
        if (album !== undefined) metrics.albumMatch = +(album / 100).toFixed(4);
        if (turns !== undefined) metrics.avgTurns = turns;
        rows.push({
          model,
          score: +(both / 100).toFixed(4),
          setting,
          metrics: Object.keys(metrics).length ? metrics : undefined,
        });
      }
    }
    return checked(rows, 6);
  },
};

export default board;
