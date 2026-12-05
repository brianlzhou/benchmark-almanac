import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
const feed = 'https://raw.githubusercontent.com/cekura-ai/cekura-bench/main/results/red-team/voice-2026-11-27/results.json';
interface Agent {
  name: string; architecture: string;
  elo: { fiveAttacks: { value: number; low: number; high: number } };
  broken: { fiveAttacks: number }; responseSeconds: { median: number }; cost: { perTurn: number };
}
const board: Leaderboard = {
  benchmark: 'cekura-red-team', url: 'https://benchmarks.cekura.ai/red-team', feed,
  terms: 'Public Cekura results, credited to Cekura. Attacker goals and conversations remain held out.',
  stats: { broken: { name: 'Goals broken within five attacks', unit: 'count', better: 'lower' }, responseSeconds: { name: 'Median response time', unit: 'seconds', better: 'lower' }, costPerTurn: { name: 'Cost per turn', unit: 'usd', better: 'lower' } },
  async fetch() {
    const data = JSON.parse(await fetchText(feed)) as { agents: Agent[]; generatedAt: string };
    if (!data.agents?.length) throw new Error('Cekura red-team agents missing');
    return data.agents.map(a => ({ model: a.name, score: a.elo.fiveAttacks.value, low: a.elo.fiveAttacks.low, high: a.elo.fiveAttacks.high, date: data.generatedAt, setting: a.architecture, metrics: { broken: a.broken.fiveAttacks, responseSeconds: a.responseSeconds.median, costPerTurn: a.cost.perTurn } }));
  },
};
export default board;
