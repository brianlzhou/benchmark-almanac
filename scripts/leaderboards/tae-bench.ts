// TAE-Bench (Tool-Use Agent Efficiency Benchmark, SeerRay Lab / Xiaomi Research).
// Reads the static window.TAE JSON embedded in the official leaderboard page (parsed as data, never executed).
// Headline score is all-task accuracy (%) across all 191 tasks, with Strategy Reasoning (43 tasks) and Routine
// Execution (148 tasks) in parts, and Effective Interaction Rate (EIR), tool calls, calls/round, rounds and tokens in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';

const URL = 'https://seerray-lab.github.io/TAE-Bench/';

interface TaskSetMetrics {
  acc?: number;
  eir?: number;
  steps?: number;
  ct?: number;
  tokens?: number;
  rounds?: number;
}

interface TaeModel {
  name?: string;
  weightGroup?: string;
  size?: number | null;
  sets?: {
    all?: TaskSetMetrics;
    strategy?: TaskSetMetrics;
    routine?: TaskSetMetrics;
  };
}

interface TaeData {
  build?: { extractedOn?: string };
  leaderboard?: { models?: TaeModel[] };
}

const board: Leaderboard = {
  benchmark: 'tae-bench',
  url: URL,
  feed: `${URL} (embedded window.TAE JSON)`,
  terms: 'Public GitHub Pages leaderboard published by SeerRay Lab; robots.txt is absent and the TAE-Bench repository is public.',
  parts: {
    strategy: { name: 'Strategy Reasoning (43 tasks)', group: 'Task group' },
    routine: { name: 'Routine Execution (148 tasks)', group: 'Task group' },
  },
  stats: {
    eir: { name: 'Effective interaction rate', unit: '%', better: 'higher', note: 'Share of tool calls contributing to evidence graphs on solved runs.' },
    steps: { name: 'Tool calls per task', unit: 'count', better: 'lower' },
    ct: { name: 'Calls per generation round', unit: 'score' },
    rounds: { name: 'Generation rounds per task', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Accuracy vs. effective interaction rate',
    x: { key: 'eir', label: 'Effective interaction rate', unit: '%', better: 'higher' },
    y: { key: 'score', label: 'Accuracy (191 tasks)', unit: '%', better: 'higher' },
    note: 'All-task accuracy against effective interaction rate across solved runs.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const data = jsonAfter<TaeData>(html, 'window.TAE =');
    const models = data.leaderboard?.models;
    if (!Array.isArray(models) || !models.length) throw new Error('TAE-Bench models missing from window.TAE');
    const date = data.build?.extractedOn && /^\d{4}-\d{2}-\d{2}$/.test(data.build.extractedOn) ? data.build.extractedOn : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of models) {
      const name = m.name?.trim();
      const all = m.sets?.all;
      if (!name || typeof all?.acc !== 'number' || !Number.isFinite(all.acc)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.sets?.strategy?.acc === 'number' && Number.isFinite(m.sets.strategy.acc)) metrics.strategy = m.sets.strategy.acc;
      if (typeof m.sets?.routine?.acc === 'number' && Number.isFinite(m.sets.routine.acc)) metrics.routine = m.sets.routine.acc;
      if (typeof all.eir === 'number' && Number.isFinite(all.eir)) metrics.eir = all.eir;
      if (typeof all.steps === 'number' && Number.isFinite(all.steps)) metrics.steps = all.steps;
      if (typeof all.ct === 'number' && Number.isFinite(all.ct)) metrics.ct = all.ct;
      if (typeof all.rounds === 'number' && Number.isFinite(all.rounds)) metrics.rounds = all.rounds;
      const open = m.weightGroup === 'open' ? true : m.weightGroup === 'closed' ? false : undefined;
      const params = typeof m.size === 'number' && Number.isFinite(m.size) && m.size > 0 ? m.size : undefined;
      rows.push({
        model: name,
        score: all.acc,
        ...(date ? { date } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(params !== undefined ? { params } : {}),
        ...(typeof all.tokens === 'number' && Number.isFinite(all.tokens) ? { tokens: all.tokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`TAE-Bench: expected at least 20 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
