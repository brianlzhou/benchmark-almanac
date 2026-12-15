// Harbor's parity file covers all 48 tasks in both test runs. The source supplies
// separate means, spreads and component runs. A mean is not recalculated from rounded values.
import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/laude-institute/harbor/main/adapters/adebench/parity_experiment.json';
interface Parity {
  adapter_name: string; agent: string; model: string; date: string;
  adapted_benchmark_size: number; parity_benchmark_size: number; number_of_runs: number;
  metrics: {
    benchmark_name: string; metric: string; original: string; harbor: string;
    original_runs: string[]; harbor_runs: string[];
  }[];
}
const board: Leaderboard = {
  benchmark: 'ade-bench', feed, url: 'https://github.com/laude-institute/harbor/tree/main/adapters/adebench',
  static: 'paper', host: 'Harbor', harnesses: 'system',
  terms: 'Harbor publishes the ADE-bench comparison and run breakdown in its public adapter repository.',
  headline: 'Mean resolved rate on the full 48-task DuckDB and dbt Core set. The two settings use the original runner and Harbor.',
  stats: {
    spread: {name: 'Reported ± spread', unit: '%'},
    first: {name: 'Run 1', unit: '%', better: 'higher'},
    second: {name: 'Run 2', unit: '%', better: 'higher'},
    third: {name: 'Run 3', unit: '%', better: 'higher'},
  },
  async fetch() {
    const experiments = await fetchJson<Parity[]>(feed);
    if (experiments.length !== 1) throw new Error('Review ADE-bench parity experiments');
    const e = experiments[0];
    const m = e.metrics[0];
    if (e.adapter_name !== 'ade-bench' || e.model !== 'claude-sonnet-4-5-20250929' || e.agent !== 'claude-code@2.1.52' ||
        e.date !== '2026-02-25' || e.number_of_runs !== 3 || e.adapted_benchmark_size !== 48 || e.parity_benchmark_size !== 48 ||
        e.metrics.length !== 1 || m.benchmark_name !== 'ADE-bench' || m.metric !== 'resolved_rate') {
      throw new Error('Review ADE-bench version and test coverage');
    }
    return (['original','harbor'] as const).map(key => {
      const pair = m[key].match(/^([\d.]+)% ± ([\d.]+)%$/);
      const values = m[key === 'original' ? 'original_runs' : 'harbor_runs'].map(v => Number(v.match(/^([\d.]+)%$/)?.[1]));
      if (!pair || values.length !== 3 || ![...values, Number(pair[1]), Number(pair[2])].every(x => x >= 0 && x <= 100)) {
        throw new Error('Malformed ADE-bench results');
      }
      return { model: e.model, harness: 'Claude Code 2.1.52', date: e.date, trials: e.number_of_runs,
        setting: (key === 'original' ? 'Original' : 'Harbor') + ', DuckDB, dbt Core', score: +pair[1],
        metrics: { spread: +pair[2], first: values[0], second: values[1], third: values[2] } };
    });
  },
};
export default board;
