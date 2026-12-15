// CorporateBench tests extraction, classification and question answering over corporate archives.
// Keep the published three-run means. Rounding the individual costs and durations before averaging
// can give different numbers. Fireworks' Epiq detailed view defines the six positions in runDetails.
import type { Leaderboard } from './types.ts';
import { fireworksBoard } from '../lib/boards/fireworks.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchJson } from '../lib/util.ts';

const id = 'legal/epiq-laer-corporatebench';
const source = fireworksBoard('corporatebench', id);
type Detail = [id: string, score: number, usdPerTask: number | null, secondsPerTask: number | null,
  wallTime: string | null, flagged: number | null];
type Run = {
  model: string;
  metrics: Record<string, { value: number; unit: string }>;
  per_run_scores: number[];
  raw: {
    reasoning: string;
    ci: { lo: number; hi: number; runs: number };
    flaggedTrials?: number;
    runDetails?: Detail[];
  };
};

const board: Leaderboard = {
  ...source,
  host: 'Fireworks AI',
  stats: {
    secondsPerTask: { name: 'Duration per task', unit: 'seconds', better: 'lower' },
    flaggedTrials: { name: 'Mean flagged trials per run', unit: 'count', better: 'lower',
      note: 'Harbor flagged these trials as errors, but the verifier scored them and they remain in the headline.' },
    ...Object.fromEntries([1, 2, 3].flatMap(n => [
      ['run' + n, { name: 'Run ' + n + ' score', unit: '%', better: 'higher' }],
      ['run' + n + 'Cost', { name: 'Run ' + n + ' cost per task', unit: 'usd', better: 'lower' }],
      ['run' + n + 'Seconds', { name: 'Run ' + n + ' duration per task', unit: 'seconds', better: 'lower' }],
      ['run' + n + 'Minutes', { name: 'Run ' + n + ' wall time', unit: 'minutes', better: 'lower' }],
      ['run' + n + 'Flagged', { name: 'Run ' + n + ' flagged trials', unit: 'count', better: 'lower' }],
    ])),
  },
  terms: 'Fireworks publishes these Epiq evaluations under https://fireworks.ai/terms-of-service.',
  async fetch() {
    const data = await fetchJson<{ benchmarks: {
      id: string; result_count: number; headline_metric: { unit: string; key: string }; results: Run[];
    }[] }>(source.feed);
    const b = data.benchmarks.find(b => b.id === id);
    if (b?.headline_metric.key !== 'acc' || b.headline_metric.unit !== 'percent' ||
        b.results.length !== b.result_count) throw new Error('Unexpected CorporateBench results');
    return checked(b.results.map(r => {
      const { lo, hi, runs } = r.raw.ci;
      const details = r.raw.runDetails;
      if (r.metrics.cost_per_task.unit !== 'USD' || r.metrics.duration_per_task.unit !== 'seconds' ||
          runs !== 3 || runs !== r.per_run_scores.length || (details && details.length !== runs)) {
        throw new Error('Unexpected CorporateBench run statistics');
      }
      const metrics: Record<string, number> = { secondsPerTask: r.metrics.duration_per_task.value };
      const keep = (key: string, v: number | undefined | null) => {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) metrics[key] = v;
      };
      keep('flaggedTrials', r.raw.flaggedTrials);
      r.per_run_scores.forEach((score, i) => {
        const key = 'run' + (i + 1);
        metrics[key] = score;
        const detail = details?.[i];
        if (!detail) return;
        const [, exact, cost, duration, wall, flagged] = detail;
        // The API's per_run_scores round to four decimal places. Keep the exact published run.
        if (!Number.isFinite(exact) || Math.abs(exact - score) > 0.000050001) throw new Error('CorporateBench run order mismatch');
        metrics[key] = exact;
        keep(key + 'Cost', cost);
        keep(key + 'Seconds', duration);
        keep(key + 'Flagged', flagged);
        const clock = typeof wall === 'string' && wall.match(/^(\d+)h ([0-5]?\d)m$/);
        if (clock) keep(key + 'Minutes', Number(clock[1]) * 60 + Number(clock[2]));
      });
      return { model: r.model, setting: r.raw.reasoning, score: r.metrics.score.value,
        low: lo, high: hi, trials: runs, cost: r.metrics.cost_per_task.value, metrics };
    }), 13);
  },
};
export default board;
