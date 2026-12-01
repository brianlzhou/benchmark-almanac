// MultiVerse (Google DeepMind et al.): 400 hidden test tasks across 35 simulated services under the bare harness.
// Reads the published v1.1.0 leaderboard and cost JSON files from the makers' website repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const LB_FEED = 'https://raw.githubusercontent.com/multiverse-benchmark/multiverse-benchmark.github.io/main/src/data/leaderboard.v1.1.0.json';
const COST_FEED = 'https://raw.githubusercontent.com/multiverse-benchmark/multiverse-benchmark.github.io/main/src/data/cost.v1.1.0.json';

interface ScoreCell {
  mean: number;
  passed?: number;
  scored?: number;
  ci95?: [number, number];
}

interface LbJson {
  sets: {
    test: {
      models: { id: string; name: string; access?: string }[];
      results: Record<string, Record<string, Record<string, ScoreCell>>>;
    };
  };
}

interface CostJson {
  pricesOn?: string;
  sets: {
    test: {
      models: { id: string; effort?: string; cost?: number; costNoCache?: number; cacheShare?: number }[];
    };
  };
}

const board: Leaderboard = {
  benchmark: 'multiverse',
  url: 'https://multiverse-benchmark.com/',
  feed: LB_FEED,
  terms: 'Published in the public multiverse-benchmark/multiverse-benchmark.github.io repository.',
  reference: ['Bare'],
  parts: {
    ST: { name: 'Single-turn', group: 'Task setting', unit: '%', better: 'higher' },
    IF: { name: 'Instruction following', group: 'Task setting', unit: '%', better: 'higher' },
    MT: { name: 'Multi-turn', group: 'Task setting', unit: '%', better: 'higher' },
    MTIF: { name: 'Multi-turn + IF', group: 'Task setting', unit: '%', better: 'higher' },
  },
  stats: {
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher', note: 'Passed tasks out of 400 hidden test tasks.' },
    costNoCache: { name: 'Uncached cost per task', unit: 'usd', better: 'lower', note: 'Average task API cost without prompt caching.' },
    cacheShare: { name: 'Prompt cache share', unit: '%', better: 'higher', note: 'Share of input tokens served from prompt cache.' },
  },
  chart: {
    title: 'Success rate vs cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Test pass rate', unit: '%', better: 'higher' },
    note: 'Held-out 400-task test pass rate under the bare harness against cached API cost per task.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [lb, costData] = await Promise.all([fetchJson<LbJson>(LB_FEED), fetchJson<CostJson>(COST_FEED)]);
    const testSet = lb.sets?.test;
    if (!testSet?.models?.length) throw new Error('MultiVerse: missing test split models');
    const costById = new Map((costData.sets?.test?.models ?? []).map((c) => [c.id, c]));
    const date = costData.pricesOn && /^\d{4}-\d{2}-\d{2}$/.test(costData.pricesOn) ? costData.pricesOn : undefined;

    const rows: LeaderboardRow[] = [];
    for (const m of testSet.models) {
      const avg = testSet.results.Average?.[m.id]?.bare;
      if (!avg || typeof avg.mean !== 'number') continue;
      const metrics: Record<string, number> = {};
      for (const settingKey of ['ST', 'IF', 'MT', 'MTIF'] as const) {
        const cell = testSet.results[settingKey]?.[m.id]?.bare;
        if (cell && typeof cell.mean === 'number') metrics[settingKey] = Math.round(cell.mean * 100) / 100;
      }
      if (typeof avg.passed === 'number') metrics.passed = avg.passed;
      const c = costById.get(m.id);
      const taskCount = avg.scored || 400;
      const costPerTask = c?.cost !== undefined ? Number((c.cost / taskCount).toPrecision(4)) : undefined;
      if (c?.costNoCache !== undefined) metrics.costNoCache = Number((c.costNoCache / taskCount).toPrecision(4));
      if (c?.cacheShare !== undefined) metrics.cacheShare = Math.round(c.cacheShare * 1000) / 10;

      rows.push({
        model: m.name,
        harness: 'Bare',
        ...(c?.effort ? { setting: c.effort } : {}),
        score: Math.round(avg.mean * 100) / 100,
        ...(date ? { date } : {}),
        ...(avg.ci95 ? { low: avg.ci95[0], high: avg.ci95[1] } : {}),
        ...(costPerTask !== undefined ? { cost: costPerTask } : {}),
        ...(m.access === 'open' ? { open: true } : m.access === 'closed' ? { open: false } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`MultiVerse: expected at least 10 test rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
