// LabRobotBench (Gamow Labs): agents diagnose and resume interrupted experiments in a simulated robotic lab.
// The public snapshot JSON reports mean partial-credit task score (0 to 1, stored as %) across three tasks,
// alongside median score, graded/total/reviewed counts and per-task cost when priced.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://gamowlabs.com/benchmarks';
const FEED = 'https://gamowlabs.com/assets/data/benchmarks.json';

interface Config {
  id: string;
  model: string;
  label?: string;
  harness?: string;
  harnessLabel?: string;
  environment?: string;
  graded?: number;
  total?: number;
  missing?: number;
  reviewed?: number;
  updatedAt?: string;
  cost?: { priced?: number; totalUsd?: number };
  metrics?: {
    score?: {
      value?: number;
      denominator?: number;
      distribution?: { median?: number };
    };
  };
}

interface Snapshot {
  benchmarks?: {
    labrobotbench?: {
      configurations?: Config[];
    };
  };
}

const board: Leaderboard = {
  benchmark: 'labrobotbench',
  url: PAGE,
  feed: `${FEED} (benchmarks.labrobotbench.configurations)`,
  terms: 'Public JSON snapshot published by Gamow Labs; robots.txt allows all paths and the page states no score-data restriction.',
  stats: {
    medianScore: { name: 'Median task score', unit: '%', better: 'higher' },
    graded: { name: 'Graded tasks', unit: 'count' },
    reviewed: { name: 'Reviewed tasks', unit: 'count' },
    missing: { name: 'Missing tasks', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Snapshot>(FEED);
    const configs = data.benchmarks?.labrobotbench?.configurations;
    if (!Array.isArray(configs) || configs.length < 3) throw new Error('LabRobotBench configurations missing');
    const rows: LeaderboardRow[] = [];
    for (const c of configs) {
      const val = c.metrics?.score?.value;
      if (!c.label && !c.model) continue;
      if (typeof val !== 'number' || !Number.isFinite(val)) continue;
      const metrics: Record<string, number> = {};
      const median = c.metrics?.score?.distribution?.median;
      if (typeof median === 'number' && Number.isFinite(median)) metrics.medianScore = Number((median * 100).toFixed(2));
      if (typeof c.graded === 'number') metrics.graded = c.graded;
      if (typeof c.reviewed === 'number') metrics.reviewed = c.reviewed;
      if (typeof c.missing === 'number') metrics.missing = c.missing;
      const cost = c.cost?.priced && c.cost.priced > 0 && typeof c.cost.totalUsd === 'number'
        ? c.cost.totalUsd / c.cost.priced
        : undefined;
      const effort = c.model.match(/-(low|medium|high|xhigh|max)$/)?.[1];
      const setting = [effort, c.environment && c.environment !== 'native' ? c.environment : ''].filter(Boolean).join(', ') || undefined;
      rows.push({
        model: c.label || c.model,
        score: Number((val * 100).toFixed(2)),
        harness: c.harnessLabel || c.harness || undefined,
        setting,
        date: c.updatedAt?.slice(0, 10),
        cost,
        metrics,
      });
    }
    if (rows.length < 3) throw new Error(`LabRobotBench: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
