// Surge supplied DAYJOB Law results to Fireworks before the standalone board's release.
// DAYJOB's own reported metrics describe mean tokens per attempt, including reasoning in output.
// Keep the existing keys so archived values remain comparable. The generic API labels conflict.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
const FEED = 'https://fireworks.ai/specialized-intelligence-index/api/index.json';
type Metric = { value: number | null; unit: string };
type Run = { model: string; metrics: Record<string, Metric>; raw?: { reasoning?: string; tokens?: number; surgeCost?: number; costRepriced?: boolean } };
const board: Leaderboard = {
  benchmark: 'dayjob-law', url: 'https://fireworks.ai/specialized-intelligence-index/benchmarks/legal/dayjob-law', feed: FEED,
  terms: 'Fireworks terms restrict automated extraction; the almanac credits Fireworks AI and benchmark owner Surge AI and links the source.',
  stats: {
    reasoningTokens: { name: 'Reasoning tokens per attempt', unit: 'tokens', better: 'lower' },
    uncachedInput: { name: 'Uncached input tokens per attempt', unit: 'tokens', better: 'lower' },
    cachedTokens: { name: 'Cached input tokens per attempt', unit: 'tokens', better: 'lower' },
    recordedOutput: { name: 'Output tokens per attempt', unit: 'tokens', better: 'lower', note: 'This includes reasoning tokens.' },
    runTotalTokens: { name: 'Total tokens per attempt', unit: 'tokens', better: 'lower' },
    surgeCostPerTask: { name: 'Surge cost per attempt', unit: 'usd', better: 'lower' },
  },
  chart:{title:'DAYJOB Law score versus cost',x:{key:'cost',label:'Model cost per attempt',unit:'$',better:'lower'},y:{key:'score',label:'Pass@1 at 95%',unit:'%',better:'higher'}},
  aliases: { 'Muse Wonder 1.0': 'muse-wonder' },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ benchmarks: { id: string; headline_metric: { unit: string }; results: Run[] }[] }>(FEED);
    const source = data.benchmarks.find(b => b.id === 'legal/dayjob-law');
    if (!source || source.headline_metric.unit !== 'percent') throw new Error('DAYJOB Law board or unit changed');
    const rows = source.results.map(r => {
      const score = r.metrics.score.value;
      if (typeof score !== 'number') throw new Error('DAYJOB Law score missing');
      const metrics = Object.fromEntries(Object.entries(r.metrics).filter(([k,v]) => k !== 'score' && k !== 'cost_per_task' && typeof v.value === 'number').map(([k,v]) => [k,v.value as number]));
      if (typeof r.raw?.tokens === 'number') metrics.runTotalTokens = r.raw.tokens;
      if (typeof r.raw?.surgeCost === 'number') metrics.surgeCostPerTask = r.raw.surgeCost;
      return { model: r.model, score, setting: r.raw?.reasoning,
        cost: r.metrics.cost_per_task?.unit === 'USD' ? r.metrics.cost_per_task.value ?? undefined : undefined, metrics };
    });
    if (!rows.length) throw new Error('DAYJOB Law rows missing');
    return rows;
  },
};
export default board;
