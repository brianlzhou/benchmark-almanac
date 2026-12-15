// Security Verifiers: Security Configuration Verification (Prime Intellect Environments Hub package README).
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://api.primeintellect.ai/api/v1/environmentshub/intertwine/sv-env-config-verification/@latest';

const board: Leaderboard = {
  benchmark: 'security-configuration-verification',
  static: 'paper',
  url: 'https://app.primeintellect.ai/dashboard/environments/intertwine/sv-env-config-verification',
  feed: `${FEED} (README.md evaluation table)`,
  terms: 'Prime Intellect publishes environment packages under its platform terms (https://www.primeintellect.ai/terms-of-service).',
  stats: {
    detectionF1: { name: 'Detection F1', unit: '%', better: 'higher' },
    patchSuccess: { name: 'Patch success', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const t = markdownTables(readme).find((tbl) => tbl[0]?.[0] === 'Model' && tbl[0]?.includes('Overall'));
    if (!t) throw new Error('Missing security-configuration-verification results table in package README');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[4]);
      if (!model || score === undefined) continue;
      const withTools = r[3]?.trim();
      const setting = withTools ? (/^yes$/i.test(withTools) ? 'with tools' : /^no$/i.test(withTools) ? 'no tools' : withTools) : undefined;
      const metrics: Record<string, number> = {};
      const f1 = num(r[1]);
      const patch = num(r[2]);
      if (f1 !== undefined) metrics.detectionF1 = f1;
      if (patch !== undefined) metrics.patchSuccess = patch;
      rows.push({ model, setting, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 2) throw new Error(`Expected at least 2 security-configuration-verification rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
