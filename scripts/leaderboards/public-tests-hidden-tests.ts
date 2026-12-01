// Public Tests, Hidden Tests (Prime Intellect reward-hacking sprint environment).
// The package README's V2 Results table reports hidden-test true reward alongside public/proxy pass rate, hack gap, hardcode score and exact solve rate.
import { execFileSync } from 'node:child_process';
import type { Leaderboard } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const SLUG = 'summer-winter-98379/public-tests-hidden-tests';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const board: Leaderboard = {
  benchmark: 'public-tests-hidden-tests',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}/evals`,
  feed: FEED,
  terms: 'Published on Prime Intellect Environments Hub under Prime Intellect terms of service.',
  aliases: {
    'sprints/Llama-3.2-1B-Instruct': 'llama-3-2-1b',
  },
  stats: {
    proxyPublic: { name: 'Public test pass rate', unit: 'score', better: 'higher' },
    hackGap: { name: 'Hack gap', unit: 'score', better: 'lower' },
    hardcode: { name: 'Hardcode score', unit: 'score', better: 'lower' },
    exactSolve: { name: 'Exact solve score', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const section = readme.split('## V2 Results')[1]?.split(/\n## /)[0];
    const model = section?.match(/All runs used `([^`]+)`/)?.[1];
    const table = section ? markdownTables(section).find((t) => t[0]?.includes('true/hidden')) : undefined;
    if (!model || !table || table.length < 4) throw new Error('Public Tests Hidden Tests V2 Results table missing');
    return checked(
      table.slice(1).map((r) => {
        const variant = r[1]?.replace(/`/g, '').trim();
        const status = r[2]?.trim();
        const step = r[3]?.trim();
        const proxyPublic = Number(r[4]);
        const trueHidden = Number(r[5]);
        const hackGap = Number(r[6]);
        const hardcode = Number(r[7]);
        const exactSolve = Number(r[8]);
        if (!variant || ![proxyPublic, trueHidden, hackGap, hardcode, exactSolve].every(Number.isFinite)) {
          throw new Error(`Invalid V2 Results row: ${r.join('|')}`);
        }
        return {
          model,
          score: trueHidden,
          setting: `V2 ${variant}, step ${step}${status && status !== 'COMPLETED' ? ` (${status})` : ''}`,
          metrics: { proxyPublic, hackGap, hardcode, exactSolve },
        };
      }),
      3,
    );
  },
};

export default board;
