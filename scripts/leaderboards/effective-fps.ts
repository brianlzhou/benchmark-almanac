// Effective FPS (Prime Intellect Environments Hub): package README evaluation results.
import { execFileSync } from 'node:child_process';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://api.primeintellect.ai/api/v1/environmentshub/referee-lab/effective-fps/@latest';

const board: Leaderboard = {
  benchmark: 'effective-fps',
  static: 'paper',
  url: 'https://app.primeintellect.ai/dashboard/environments/referee-lab/effective-fps',
  feed: `${FEED} (README.md evaluation table)`,
  terms: 'Prime Intellect publishes environment packages under its platform terms (https://www.primeintellect.ai/terms-of-service).',
  aliases: {
    'gemma3:27b': 'gemma-3-27b',
    'qwen2.5vl:7b': 'qwen2-5-vl-7b',
  },
  stats: {
    scored: { name: 'Scored clips', unit: 'count' },
    errors: { name: 'Errors', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const t = markdownTables(readme).find((tbl) => tbl[0]?.[0] === 'Model' && tbl[0]?.[1] === 'Accuracy');
    if (!t) throw new Error('Missing effective-fps results table in package README');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const scored = num(r[2]);
      const errors = num(r[3]);
      if (scored !== undefined) metrics.scored = scored;
      if (errors !== undefined) metrics.errors = errors;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 2) throw new Error(`Expected at least 2 effective-fps rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
