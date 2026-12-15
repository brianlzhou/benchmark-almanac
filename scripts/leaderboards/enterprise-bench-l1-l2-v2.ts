// Harbor reports pass@2 through pass@5 alongside single-trial accuracy.
// Enterprise-Bench v2 scores agents on 42 enterprise tasks. Accuracy is the percentage of successful trials.
// Harbor's leaderboard tab requests its rows from a public server action on the dataset page.
import type { Leaderboard } from './types.ts';
import { harborMetricKey } from './enterprise-bench-l1-l2.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight } from '../lib/html.ts';

const url = 'https://hub.harborframework.com/datasets/Enterprise-Bench/l1-l2-bench-v2?tab=leaderboard';
interface Entry {
  id: string;
  metadata: { model_display_name: string; agent_display_name: string; agent_org_display_name: string };
  metrics: Record<string, number | string> & { accuracy: number; n_trials: number; total_cost_usd: number };
  created_at: string;
}
const board: Leaderboard = {
  benchmark: 'enterprise-bench-l1-l2-v2', url, feed: url,
  terms: 'Public leaderboard on Harbor Hub, subject to Harbor’s terms.',
  harnesses: 'system',
  costPer: 'run',
  stats: {
    passAt2: { name: 'pass@2', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt3: { name: 'pass@3', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt4: { name: 'pass@4', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    passAt5: { name: 'pass@5', unit: 'score', better: 'higher', note: 'Pass rate from 0 to 1.' },
    runTotalTokens: { name: 'Total run tokens', unit: 'tokens' },
    runOutputTokens: { name: 'Total run output tokens', unit: 'tokens' },
    runCachedInputTokens: { name: 'Cached input tokens', unit: 'tokens' },
    runUncachedInputTokens: { name: 'Uncached input tokens', unit: 'tokens' },
    latency: { name: 'Average trial duration', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    const flight = nextFlight(await fetchText(url));
    const anchor = flight.indexOf('"Enterprise-Bench / L1-L2 Bench v2"');
    if (anchor < 0) throw new Error('Enterprise-Bench leaderboard changed');
    const rowsAt = flight.indexOf('"rows":[', anchor);
    if (rowsAt < 0) throw new Error('Enterprise-Bench leaderboard rows missing');
    const rawRows = jsonAt<Entry[]>(flight, rowsAt + '"rows":'.length);
    if (!Array.isArray(rawRows) || rawRows.length < 2) throw new Error('Enterprise-Bench leaderboard changed');
    return rawRows.map(row => {
      const { accuracy, n_trials, total_cost_usd, ...other } = row.metrics;
      if (!row.metadata.model_display_name || !Number.isFinite(accuracy) || !Number.isFinite(n_trials)) throw new Error('Incomplete Enterprise-Bench row');
      const outTok = typeof other.output_tokens === 'number' && Number.isFinite(other.output_tokens) ? other.output_tokens : undefined;
      return { model: row.metadata.model_display_name, score: accuracy, harness: row.metadata.agent_display_name,
        agentOrg: row.metadata.agent_org_display_name, trials: n_trials, cost: total_cost_usd,
        tokens: n_trials > 0 && outTok !== undefined ? outTok / n_trials : undefined,
        date: row.created_at.replace(/^\$D/, '').slice(0, 10), link: url.split('?')[0] + '/latest/leaderboards/main/rows/' + row.id,
        metrics: Object.fromEntries(Object.entries(other).filter((e): e is [string, number] => typeof e[1] === 'number').map(([key, value]) => [harborMetricKey(key), value])) };
    });
  },
};
export default board;
