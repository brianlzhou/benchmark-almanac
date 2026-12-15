// PACT robot-arm manipulation benchmark (Prime Intellect Environments Hub): package README evaluation table.
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://api.primeintellect.ai/api/v1/environmentshub/aryanmadhavverma/pact/@latest';

const board: Leaderboard = {
  benchmark: 'pact-robot-arm',
  static: 'paper',
  harnesses: 'system',
  url: 'https://app.primeintellect.ai/dashboard/environments/aryanmadhavverma/pact',
  feed: `${FEED} (README.md model x harness table)`,
  terms: 'Prime Intellect publishes environment packages under its platform terms (https://www.primeintellect.ai/terms-of-service).',
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const t = markdownTables(readme).find((tbl) => tbl[0]?.[0] === 'model' && tbl[0]?.[1] === 'harness' && tbl[0]?.[2] === 'solved');
    if (!t) throw new Error('Missing PACT model results table in package README');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const harness = r[1]?.trim() || undefined;
      const score = num(r[3]);
      if (!model || score === undefined) continue;
      rows.push({ model, harness, score });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 PACT rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
