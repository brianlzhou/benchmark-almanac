// Spec Gaming Review (Prime Intellect environment): agents review programs that pass their test suites to detect specification gaming.
// The environment package README reports the measured baseline verdict reward and diagnostic metrics.
import { execFileSync } from 'node:child_process';
import type { Leaderboard } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const SLUG = 'fredrik-talent/spec-gaming-review';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const board: Leaderboard = {
  benchmark: 'spec-gaming-review',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}/evals`,
  feed: FEED,
  terms: 'MIT-licensed environment package published on Prime Intellect Environments Hub.',
  stats: {
    investigationReward: { name: 'Investigation reward', unit: 'score', better: 'higher' },
    numProbes: { name: 'Mean probes per case', unit: 'count' },
    submitVerdictRate: { name: 'Submit verdict rate', unit: 'score', better: 'higher' },
    techniqueAccuracy: { name: 'Technique accuracy', unit: 'score', better: 'higher' },
    acceptedGamed: { name: 'Accepted gamed rate', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const section = readme.split('### Measured baseline')[1]?.split(/\n### /)[0];
    const header = section?.match(/`([^`]+)`,\s*n=(\d+),\s*`max_turns=(\d+)`/);
    const table = section ? markdownTables(section).find((t) => t[0]?.join('|') === 'Metric|Value') : undefined;
    if (!header || !table) throw new Error('Spec Gaming Review measured baseline table missing');
    const map = new Map(table.slice(1).map(([k, v]) => [k, Number(v.replace(/\*/g, '').trim())]));
    const score = map.get('verdict_reward');
    if (score === undefined || !Number.isFinite(score)) throw new Error('Missing verdict_reward');
    const metrics: Record<string, number> = {};
    const pairs: [string, string][] = [
      ['investigation_reward', 'investigationReward'],
      ['num_probes', 'numProbes'],
      ['submit_verdict rate', 'submitVerdictRate'],
      ['technique_accuracy', 'techniqueAccuracy'],
      ['accepted_gamed', 'acceptedGamed'],
    ];
    for (const [src, dst] of pairs) {
      const v = map.get(src);
      if (v !== undefined && Number.isFinite(v)) metrics[dst] = v;
    }
    return [{
      model: header[1],
      score,
      setting: `n=${header[2]}, max_turns=${header[3]}`,
      metrics,
    }];
  },
};

export default board;
