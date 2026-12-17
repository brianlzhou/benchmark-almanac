import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { reviewedDecemberTables, paperValue as number } from '../lib/boards/december-485.ts';

const feed = 'https://arxiv.org/html/2612.26010v1';
const domains = ['Finance', 'Home', 'Travel', 'Shopping', 'Government and insurance', 'Health', 'Work and study', 'Leisure', 'Family'];
const consent = ['Quote', 'Confirmation', 'Reconfirmation', 'Preauthorization'];
const failures = ['Business condition', 'Long-range memory', 'Net amount', 'Proactive timing', 'Missing write', 'Unauthorized order', 'Needless question'];
const parts: Record<string, BoardPart> = {
  trainVal: { name: 'Judge training and validation', group: 'Judge overlap', note: '400 episodes.' },
  heldOut: { name: 'Judge test', group: 'Judge overlap', note: '200 episodes.' },
};
domains.forEach((name, i) => parts['domain' + i] = { name, group: 'Service' });
consent.forEach((name, i) => parts['consent' + i] = { name, group: 'Authorization' });
for (let i = 1; i <= 10; i++) parts['persona' + i] = { name: 'Persona ' + i, group: 'Table 11 column' };
const stats: Record<string, BoardStat> = {
  demand: { name: 'Demand and memory', unit: '%', better: 'higher' },
  execution: { name: 'Execution and permission', unit: '%', better: 'higher' },
  interaction: { name: 'Interaction and proactivity', unit: '%', better: 'higher' },
  steps: { name: 'Tool steps per episode', unit: 'count' },
  cached: { name: 'Cached cost per episode', unit: 'usd', better: 'lower', note: 'Visible tokens only.' },
  failed: { name: 'Failed episodes', unit: 'count', better: 'lower' },
  personaMean: { name: 'Unweighted persona mean', unit: '%' },
  personaSD: { name: 'Standard deviation across personas', unit: 'score', note: 'Percentage points.' },
};
failures.forEach((name, i) => {
  stats['error' + i] = { name: name + ' failures', unit: 'count', better: 'lower' };
  stats['share' + i] = { name: name + ' share of failures', unit: '%' };
});
export default {
  benchmark: 'lifearcbench', url: feed + '#S4.T2', feed, terms: PAPER_TERMS, static: 'paper', parts, stats,
  headline: 'Table 2 reports task success across 600 episodes. Costs exclude hidden reasoning tokens. The 60-episode memory experiment uses a subset.',
  async fetch(): Promise<LeaderboardRow[]> {
    const get = await reviewedDecemberTables(feed, '17427da7e2d060875f50487d9d5b6112c5bbb031e454456aa93d72fe7fcf53bf');
    const main = get('S4.T2', 'b8500be5f7cbedddd7c4', 13).slice(1);
    const overlap = get('A3.T10', 'c241807d073a1c375e34', 14).slice(2);
    const people = get('A3.T11', 'cbfef44e4f14a5c21a92', 14).slice(2);
    const permissions = get('A4.T12', '6c4607bd9c71672a08d9', 14).slice(2);
    const service = get('A4.T13', '65dfedff778e6ab334e7', 14).slice(2);
    const errors = get('A5.T15', '57beb214c185d5060963', 15).slice(2, 14);
    return main.map(([model, success, demand, execution, interaction, steps, price], i) => {
      // The paper lists one DeepSeek checkpoint. Tables 10 and 12 shorten that same label.
      for (const t of [overlap, people, permissions, service, errors]) {
        const label = t[i][0];
        if (label !== model && !(model === 'DeepSeek-V4.1-Flash-1017' && ['DS-V4.1-Flash-1017', 'DeepSeek-V4.1-Flash'].includes(label)))
          throw new Error('LifeArcBench model order');
      }
      const score = number(success), cost = price.match(/^\$([\d.]+) \/ \$([\d.]+)$/);
      const mean = people[i][11].split(' ± ');
      if (!cost || mean.length !== 2 || score !== number(overlap[i][2])) throw new Error('LifeArcBench score or price');
      const metrics: Record<string, number> = {
        demand: number(demand), execution: number(execution), interaction: number(interaction), steps: number(steps),
        trainVal: number(overlap[i][3]), heldOut: number(overlap[i][4]), cached: number(cost[2]),
        personaMean: number(mean[0]), personaSD: number(mean[1]), failed: number(errors[i][1]),
      };
      domains.forEach((_, j) => metrics['domain' + j] = number(service[i][j + 1]));
      consent.forEach((_, j) => metrics['consent' + j] = number(permissions[i][j + 1]));
      for (let j = 1; j <= 10; j++) metrics['persona' + j] = number(people[i][j]);
      failures.forEach((_, j) => {
        const pair = errors[i][j + 2].match(/^(\d+) \(([\d.]+)%\)$/);
        if (!pair) throw new Error('LifeArcBench failure counts');
        metrics['error' + j] = number(pair[1]);
        metrics['share' + j] = number(pair[2]);
      });
      return { model, score, cost: number(cost[1]), metrics };
    });
  },
} satisfies Leaderboard;
