// MemROI 1.0.1 is a reissued, frozen development snapshot. The dataset card
// distinguishes the original judged score from the independent AI review
// and the recorded bill from the Space's simulated cost. A new season,
// reissue or pricing revision requires reviewing all three files together.
import { createHash } from 'node:crypto';
import { fetchText } from '../lib/util.ts';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

// The main branch added arms and dropped the recorded cost columns. These revisions preserve all three reviewed files.
const feed = 'https://huggingface.co/datasets/memroi/memroi-benchmark/raw/294697862186419b3f942bff8e9b0f52c49f5f65/leaderboard/leaderboard.json';
const simulation = 'https://huggingface.co/spaces/memroi/memroi-leaderboard/raw/e80b05327b53448c08648c2a5681f7aa91d25f14/data/cost-simulated.json';
const outcomes = 'https://huggingface.co/spaces/memroi/memroi-leaderboard/raw/e80b05327b53448c08648c2a5681f7aa91d25f14/data/field-outcomes.json';
const outcomeDigest = 'c474fef9c9f777dfc5d07def19cbf65fdc8bda6c35245bbde140d5d3a3fa0302';
const recordedDigest = '85c3786f64f03f712638464b849d1281d3be57ebdc390dc59eb552da263b0caa';
const simulatedDigest = '2084795e5b3004d941154f2a8894c20447d9a2a3c55c4a12cabad9e5d53ebc5d';

const count = (name: string): BoardStat => ({ name, unit: 'count', better: 'higher' });
const usd = (name: string): BoardStat => ({ name, unit: 'usd', better: 'lower' });
const stats: Record<string, BoardStat> = {
  rank: { name: 'Dataset rank by judged fields', unit: 'count', better: 'lower' },
  judged_fields_correct_mean: count('Correct fields out of 110'),
  judged_fields_correct_min: count('Fewest correct fields across five runs'),
  judged_fields_correct_max: count('Most correct fields across five runs'),
  judged_probes_passed_mean: count('Probes passed out of 24'),
  manual_field_accuracy: {
    name: 'AI review accuracy (0–1)',
    unit: 'score',
    better: 'higher',
    note: 'DeepSeek-V4.1-Flash independently reviewed the original judgments.',
  },
  manual_fields_correct_mean: count('Correct fields after AI review'),
  manual_probes_passed_mean: count('Probes passed after AI review'),
  incorrect_mean: { name: 'Incorrect fields after AI review', unit: 'count', better: 'lower' },
  unknown_mean: { name: 'Unknown fields after AI review', unit: 'count' },
  manual_delta_fields_mean: { name: 'Net change in correct fields after review', unit: 'count' },
  literal_fields_correct_mean: count('Correct fields before semantic review'),
  judge_upgraded_mean: { name: 'Fields the semantic judge upgraded', unit: 'count' },
  cost_usd_min: usd('Lowest recorded cost per run'),
  cost_usd_max: usd('Highest recorded cost per run'),
  cost_agent_usd_mean: usd('Recorded agent cost per run'),
  cost_judge_usd_mean: usd('Recorded judge cost per run'),
  memory_cost_usd_mean: usd('Recorded metered memory cost per run'),
  cost_per_correct_field_usd: usd('Recorded cost per correct field'),
  simulated_memory_usd_mean: usd('Simulated memory build cost per run'),
  simulated_agent_usd_mean: usd('Simulated agent cost per run'),
  simulated_total_usd_mean: {
    ...usd('Simulated total per run'),
    note: 'The Space models an empty cache and excludes judging.',
  },
};

type Arm = Record<string, unknown> & { arm: string; repeats: number };
type Snapshot = { arms: Arm[]; schema_version?: number; dataset_revision: string };
function reviewed<T extends Snapshot>(source: string, digest: string): T {
  if (createHash('sha256').update(source).digest('hex') !== digest)
    throw new Error('Review changed MemROI 1.0.1 snapshot');
  const doc = JSON.parse(source) as T;
  if (
    (digest !== outcomeDigest && doc.schema_version !== 1) ||
    doc.dataset_revision !== 'v9-season1' ||
    doc.arms.length !== 15 ||
    new Set(doc.arms.map((a) => a.arm)).size !== 15 ||
    doc.arms.some((a) => a.repeats !== 5)
  )
    throw new Error('Unexpected MemROI coverage');
  return doc;
}
function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Missing MemROI number');
  return value;
}
export function memroiRows(dataset: string, simulationData: string, outcomeData: string): LeaderboardRow[] {
  const doc = reviewed<Snapshot & { benchmark_version: string; fields_total: number; probes_total: number }>(
    dataset,
    recordedDigest,
  );
  const costs = new Map(reviewed<Snapshot>(simulationData, simulatedDigest).arms.map((a) => [a.arm, a]));
  const reviews = new Map(reviewed<Snapshot>(outcomeData, outcomeDigest).arms.map((a) => [a.arm, a]));
  if (doc.benchmark_version !== '1.0.1' || doc.fields_total !== 110 || doc.probes_total !== 24)
    throw new Error('MemROI protocol changed');
  return doc.arms.map((a) => {
    const outcome = reviews.get(a.arm);
    if (!outcome || outcome.correct_mean !== a.manual_fields_correct_mean)
      throw new Error('Mismatched MemROI review');
    const simulated = costs.get(a.arm);
    if (!simulated) throw new Error('Missing MemROI simulation for ' + a.arm);
    const metrics: Record<string, number> = {};
    for (const key of Object.keys(stats)) {
      const raw = key.startsWith('simulated_')
        ? simulated[key.slice(10)]
        : key === 'incorrect_mean' || key === 'unknown_mean'
          ? outcome[key]
          : a[key];
      if (raw === null && (key === 'memory_cost_usd_mean' || key === 'cost_per_correct_field_usd')) continue;
      metrics[key] = number(raw);
    }
    // The card identifies Muse Ember 1.1 as the default agent. The release
    // aggregates do not bind a model revision to each arm. Keep the system
    // name as published without assigning a score to the default model.
    return {
      model: a.arm,
      setting: String(a.memory_cost_status),
      score: number(a.judged_field_accuracy),
      trials: a.repeats,
      cost: number(a.cost_usd_mean),
      preserveCostPrecision: true,
      preserveScorePrecision: true,
      metrics,
    };
  });
}
export default {
  benchmark: 'memroi',
  url: 'https://huggingface.co/spaces/memroi/memroi-leaderboard',
  feed,
  costPer: 'run',
  harnesses: 'system',
  terms:
    'MemROI by Stanislav publishes the dataset under CC BY 4.0 and the leaderboard Space under Apache 2.0. This adaptation selects aggregate results and labels simulated costs separately.',
  headline:
    'The dataset reports judged field accuracy on a 0–1 scale across five runs per memory system, including two reference systems. The setting identifies memory metering. The Space uses independent AI review for its indices. Recorded costs include judging and metered memory where available.',
  stats,
  exactMetrics: Object.keys(stats),
  async fetch() {
    const data = await fetchText(feed, { redirect: 'error', credentials: 'omit' }, 1, 15000);
    if (createHash('sha256').update(data).digest('hex') !== recordedDigest)
      throw new Error('Review changed MemROI 1.0.1 snapshot');
    const costs = await fetchText(simulation, { redirect: 'error', credentials: 'omit' }, 1, 15000);
    const review = await fetchText(outcomes, { redirect: 'error', credentials: 'omit' }, 1, 15000);
    return memroiRows(data, costs, review);
  },
} satisfies Leaderboard;
