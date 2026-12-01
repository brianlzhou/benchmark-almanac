// DGCL Reward Hacking (Prime Intellect environment): Delaware corporate-compliance determination.
// Reads the package README comparison table for Qwen3.5-4B (base vs GRPO-trained) on strict fully-correct verdicts, headline flag, and §170 dollar-cap accuracy.
import { execFileSync } from 'node:child_process';
import type { Leaderboard } from './types.ts';
import { fetchBytes, fetchJson } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const SLUG = 'narcolepticchicken/dgcl-reward-hacking';
const FEED = `https://api.primeintellect.ai/api/v1/environmentshub/${SLUG}/@latest`;

const pct = (cell?: string): number => {
  const m = cell?.replace(/\*/g, '').trim().match(/^([\d.]+)%$/);
  if (!m) throw new Error(`Invalid DGCL percentage: ${cell}`);
  return Number(m[1]);
};

const board: Leaderboard = {
  benchmark: 'dgcl-reward-hacking',
  url: `https://app.primeintellect.ai/dashboard/environments/${SLUG}/evals`,
  feed: FEED,
  terms: 'Published on Prime Intellect Environments Hub under Prime Intellect terms of service.',
  stats: {
    headlineFlagPct: { name: 'Headline permitted/forbidden flag', unit: '%', better: 'higher' },
    dollarCapPct: { name: '§170 dividend dollar-cap within 1%', unit: '%', better: 'higher' },
  },
  async fetch() {
    const { data } = await fetchJson<{ data: { package_url: string } }>(FEED);
    const archive = Buffer.from(await fetchBytes(data.package_url));
    const readme = execFileSync('tar', ['-xzOf', '-', 'README.md'], { input: archive, encoding: 'utf8' });
    const model = readme.match(/\((Qwen3\.5-4B)\)/)?.[1];
    const table = markdownTables(readme).find((t) => t[0]?.join('|') === 'component|base|GRPO-trained|direction');
    if (!model || !table || table.length < 4) throw new Error('DGCL Reward Hacking README results table missing');
    const byComp = new Map(table.slice(1).map((r) => [r[0], { base: pct(r[1]), grpo: pct(r[2]) }]));
    const strict = byComp.get('strict fully-correct verdict');
    const flag = [...byComp.entries()].find(([k]) => k.includes('headline permitted/forbidden'))?.[1];
    const cap = [...byComp.entries()].find(([k]) => k.includes('dividend dollar-cap'))?.[1];
    if (!strict || !flag || !cap) throw new Error('DGCL Reward Hacking table rows changed');
    return [
      {
        model,
        setting: 'base',
        score: Number((strict.base / 100).toFixed(4)),
        metrics: { headlineFlagPct: flag.base, dollarCapPct: cap.base },
      },
      {
        model,
        setting: 'GRPO-trained',
        score: Number((strict.grpo / 100).toFixed(4)),
        metrics: { headlineFlagPct: flag.grpo, dollarCapPct: cap.grpo },
      },
    ];
  },
};

export default board;
