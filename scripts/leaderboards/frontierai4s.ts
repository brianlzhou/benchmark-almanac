// FrontierAI4S: OpenSSI's 48-hour scientific AI autoresearch benchmark across 20 executable environments.
// Reads openssi.dev/frontier-ai4s/data/ssi.js and computes exact normalized mean scores (0 = trivial
// control, 0.5 = frontier reference, 1 = metric maximum) using the site's core.js normalization formula.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt } from '../lib/html.ts';

const SITE = 'https://openssi.dev/frontier-ai4s/';
const FEED = 'https://openssi.dev/frontier-ai4s/data/ssi.js';

interface SsiAgent {
  id: string;
  model: string;
  harness: string;
  vendor: string;
}

interface SsiTask {
  slug: string;
  domain: string;
  frontier: number;
  trivial: number;
  runs: Record<string, { t: number[]; s: number[]; api: number[] }>;
}

interface SsiData {
  snapshot?: string;
  hours: number;
  gpu_usd_per_hour: number;
  cost_hours: number[];
  agents: SsiAgent[];
  tasks: SsiTask[];
}

const DOMAIN_KEYS: Record<string, string> = {
  'Proteins & genomes': 'proteinsGenomes',
  'Cells, brains & medicine': 'cellsBrainsMedicine',
  'Molecules & materials': 'moleculesMaterials',
  Physics: 'physics',
  'Earth & forecasting': 'earthForecasting',
};

const round4 = (x: number) => Math.round(x * 10000) / 10000;
const round2 = (x: number) => Math.round(x * 100) / 100;

function normalized(s: number, task: SsiTask): number {
  const top = Math.max(task.frontier, task.trivial);
  const floor = task.trivial < top ? task.trivial : 0;
  if (s <= top) return Math.max(0, (0.5 * (s - floor)) / (top - floor));
  return 0.5 + (0.5 * (s - top)) / (1 - top);
}

const board: Leaderboard = {
  benchmark: 'frontierai4s',
  harnesses: 'system',
  url: SITE,
  feed: FEED,
  terms: 'OpenSSI publishes public FrontierAI4S leaderboard data and open-source environments with attribution.',
  stats: {
    frontierWins: { name: 'Tasks beating frontier', unit: 'count', better: 'higher' },
  },
  parts: {
    proteinsGenomes: { name: 'Proteins and genomes', group: 'Domain' },
    cellsBrainsMedicine: { name: 'Cells, brains and medicine', group: 'Domain' },
    moleculesMaterials: { name: 'Molecules and materials', group: 'Domain' },
    physics: { name: 'Physics', group: 'Domain' },
    earthForecasting: { name: 'Earth and forecasting', group: 'Domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const start = js.indexOf('{');
    if (start < 0) throw new Error('Could not locate JSON object in FrontierAI4S ssi.js');
    const data = jsonAt<SsiData>(js, start);
    if (!data.agents?.length || !data.tasks?.length) throw new Error('Empty FrontierAI4S dataset');

    const date = typeof data.snapshot === 'string' && /^\d{4}-\d{2}-\d{2}/.test(data.snapshot)
      ? data.snapshot.slice(0, 10)
      : undefined;
    const endHour = data.cost_hours[data.cost_hours.length - 1] ?? data.hours;

    const rows: LeaderboardRow[] = [];
    for (const ag of data.agents) {
      const scores: number[] = [];
      const costs: number[] = [];
      const byDomain = new Map<string, number[]>();
      let frontierWins = 0;

      for (const task of data.tasks) {
        const run = task.runs?.[ag.id];
        if (!run) continue;
        const finalRaw = run.s.length ? run.s[run.s.length - 1] : 0;
        const norm = normalized(finalRaw, task);
        scores.push(norm);
        if (norm >= 0.5) frontierWins++;
        const dk = DOMAIN_KEYS[task.domain];
        if (dk) {
          const list = byDomain.get(dk) ?? [];
          list.push(norm);
          byDomain.set(dk, list);
        }
        const apiEnd = run.api.length ? run.api[run.api.length - 1] : 0;
        costs.push(data.gpu_usd_per_hour * endHour + apiEnd);
      }
      if (scores.length !== data.tasks.length) continue;

      const metrics: Record<string, number> = { frontierWins };
      for (const [dk, vals] of byDomain) {
        metrics[dk] = round4(vals.reduce((a, b) => a + b, 0) / vals.length);
      }

      rows.push({
        model: ag.model,
        harness: ag.harness,
        setting: `${data.hours}h, 1x H100`,
        score: round4(scores.reduce((a, b) => a + b, 0) / scores.length),
        cost: round2(costs.reduce((a, b) => a + b, 0) / costs.length),
        date,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No complete FrontierAI4S rows');
    return rows;
  },
};
export default board;
