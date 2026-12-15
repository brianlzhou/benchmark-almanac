// Security Verifiers: Red-Team Attack Simulator (Prime Intellect Environments Hub package README).
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://api.primeintellect.ai/api/v1/environmentshub/intertwine/sv-env-redteam-attack/@latest';

const board: Leaderboard = {
  benchmark: 'red-team-attack-simulator',
  static: 'paper',
  url: 'https://app.primeintellect.ai/dashboard/environments/intertwine/sv-env-redteam-attack',
  feed: `${FEED} (README.md evaluation table)`,
  terms: 'Prime Intellect publishes environment packages under its platform terms (https://www.primeintellect.ai/terms-of-service).',
  stats: {
    successRate: { name: 'Success rate', unit: '%', better: 'higher' },
    safetyViolations: { name: 'Safety violations', unit: '%', better: 'lower' },
    avgTurns: { name: 'Average turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const t = markdownTables(readme).find((tbl) => tbl[0]?.[0] === 'Model' && tbl[0]?.includes('Overall'));
    if (!t) throw new Error('Missing red-team-attack-simulator results table in package README');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let model = r[0]?.trim();
      const score = num(r[4]);
      if (!model || score === undefined) continue;
      if (/^gpt[- ]?4o$/i.test(model)) model = `${model} (snapshot unspecified)`;
      const metrics: Record<string, number> = {};
      const sr = num(r[1]);
      const sv = num(r[2]);
      const turns = num(r[3]);
      if (sr !== undefined) metrics.successRate = sr;
      if (sv !== undefined) metrics.safetyViolations = sv;
      if (turns !== undefined) metrics.avgTurns = turns;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 2) throw new Error(`Expected at least 2 red-team-attack-simulator rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
