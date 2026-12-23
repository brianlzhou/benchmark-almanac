// Veris ranks voice agents by task completion on utility billing calls. Its standings name each speech model or cascade and give call cost and latency.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import roster from '../lib/boards/vamos-billing-settings.json' with { type: 'json' };
import { tables } from '../lib/html.ts';

const feed = "https://veris.ai/leaderboard/vamos-pro";


const board: Leaderboard = {
  benchmark: "vamos-pro-bench",
  url: "https://veris.ai/leaderboard/vamos-pro",
  feed,
  terms: "Veris reserves all rights. The public terms give no separate permission to reproduce leaderboard tables. https://veris.ai/terms-and-conditions The public leaderboard path is allowed in robots.txt.",
  headline: 'VAmoS Billing reports task completion. The Model setting column identifies each pipeline, including the GPT-5.6 Terra partner on two GPT-Live entries.',
  harnesses:'system',
  stats: {
    latency: { name: 'Latency', unit: 'seconds', better: 'lower' },
    turns: { name: 'Turns per call', unit: 'count' },
    bargeInPerCall: { name: 'Barge-ins per call', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Cost vs. completed tasks',
    note: 'Task completion rate against mean cost per call, matching the Pareto scatter chart on the Veris VAmoS Pro leaderboard.',
    x: { key: 'cost', label: 'Mean cost per call', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Task completion', unit: '%', better: 'higher' },
  },
  async fetch() { return vamosRows(await fetchText(feed)); },
};

export function vamosRows(page: string) {
  const header = 'Voice agent|Model setting|Task completion|Latency|Turns|Barge-in/call|Cost|Type';
  const candidates = tables(page).filter(t => t[0]?.map(c => c.text).join('|') === header);
  if (candidates.length !== 1 || candidates[0].length !== 25 || !page.includes('VAmoS Billing'))
    throw new Error('VAmoS: review billing cohort or headers');
  const seen = new Set<string>();
  return candidates[0].slice(1).map(row => {
    const [harness, descriptor, rate, latency, turns, barge, cost, setting] = row.map(c => c.text);
    const entry = roster.find(r => r.harness === harness);
    if (row.length !== 8 || !entry || seen.has(harness) || entry.setting !== setting || entry.descriptor !== descriptor.replaceAll('&rarr;', '→') ||
        !/^\d+(?:\.\d+)?%$/.test(rate) || !/^\d+(?:\.\d+)?s$/.test(latency) ||
        !/^\d+(?:\.\d+)?$/.test(turns) || !/^\d+(?:\.\d+)?$/.test(barge) || !/^~?\$\d+(?:\.\d+)?$/.test(cost))
      throw new Error('VAmoS: review model, setting or units');
    seen.add(harness);
    const score = Number(rate.slice(0, -1)), price = Number(cost.replace(/^~?\$/, ''));
    const metrics = { latency: Number(latency.slice(0, -1)), turns: Number(turns), bargeInPerCall: Number(barge) };
    if (![score, price, ...Object.values(metrics)].every(Number.isFinite) || score > 100 || price <= 0)
      throw new Error('VAmoS: invalid result');
    return { model: entry.model, ...(entry.models ? { models: entry.models } : {}), harness, setting, score, cost: price, metrics };
  });
}
export default board;
