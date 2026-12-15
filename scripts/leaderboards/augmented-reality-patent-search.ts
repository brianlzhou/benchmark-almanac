// Augmented Reality Patent Search (Prime Intellect Environments Hub): package README evaluation results.
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://api.primeintellect.ai/api/v1/environmentshub/john-oh/patents-ar-env/@latest';

const board: Leaderboard = {
  benchmark: 'augmented-reality-patent-search',
  static: 'paper',
  url: 'https://app.primeintellect.ai/dashboard/environments/john-oh/patents-ar-env',
  feed: `${FEED} (README.md evaluation table)`,
  terms: 'Prime Intellect publishes environment packages under its platform terms (https://www.primeintellect.ai/terms-of-service).',
  stats: {
    avgToolCalls: { name: 'Average tool calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const t = markdownTables(readme).find((tbl) => tbl[0]?.[0] === 'Model' && tbl[0]?.[1] === 'Success Rate');
    if (!t) throw new Error('Missing patents-ar-env results table in package README');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const avgToolCalls = num(r[2]);
      rows.push({ model, score, ...(avgToolCalls !== undefined ? { metrics: { avgToolCalls } } : {}) });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 patents-ar-env rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
