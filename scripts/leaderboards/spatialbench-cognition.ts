import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.21471';

// Table 2 abbreviates Instruct/Thinking names that Table 3 spells out in full.
const MODEL_MAP: Record<string, string> = {
  'Claude-sonnet-4-5': 'Claude Sonnet 4.5',
  'Qwen3-VL-235B-A22B-Inst': 'Qwen3-VL-235B-A22B-Instruct',
  'Qwen3-VL-235B-A22B-Thin': 'Qwen3-VL-235B-A22B-Thinking',
  'Qwen2.5-VL-72B-Inst': 'Qwen2.5-VL-72B-Instruct',
  'Qwen3-VL-30B-A3B-Inst': 'Qwen3-VL-30B-A3B-Instruct',
  'Qwen3-VL-30B-A3B-Thin': 'Qwen3-VL-30B-A3B-Thinking',
};

const TASKS = [
  ['objCount', 'Object Count'],
  ['objSize', 'Object Size'],
  ['roomSize', 'Room Size'],
  ['absDistance', 'Absolute Distance'],
  ['appOrder', 'Appearance Order'],
  ['appOrderSelfDef', 'Appearance Order (Self-Def Route)'],
  ['relDistance', 'Relative Distance'],
  ['relDirection', 'Relative Direction'],
  ['relCount', 'Relative Count'],
  ['multiHop', 'Multi-Hop Reasoning'],
  ['affordance', 'Affordance'],
  ['landmarkLocation', 'Landmark Constrained Location'],
  ['causalReasoning', 'Causal Reasoning'],
  ['visualCommands', 'Visual Based Commands'],
  ['routePlan', 'Route Plan'],
] as const;

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export default {
  benchmark: 'spatialbench-cognition',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpatialBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline: 'SpatialBench complexity-aware overall score (%) across five progressive spatial cognition levels from Table 2, with per-level and per-task scores from Tables 2 and 3 in parts and unweighted level average in stats.',
  parts: {
    observation: { name: 'Observation', group: 'Cognitive Level' },
    topology: { name: 'Topology and Relation', group: 'Cognitive Level' },
    symbolic: { name: 'Symbolic Reasoning', group: 'Cognitive Level' },
    causality: { name: 'Causality', group: 'Cognitive Level' },
    planning: { name: 'Planning', group: 'Cognitive Level' },
    ...Object.fromEntries(TASKS.map(([k, name]) => [k, { name, group: 'Task' }])),
  },
  stats: {
    unweightedAvg: { name: 'Unweighted Level Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Comprehensive evaluation results on SpatialBench/i.test(x.caption),
    );
    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Detailed evaluation results on SpatialBench/i.test(x.caption),
    );
    if (!t2 || !t3) throw new Error('spatialbench-cognition: Tables 2 or 3 not found');

    const taskByModel = new Map<string, Record<string, number>>();
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Human\b/i.test(raw)) continue;
      const m: Record<string, number> = {};
      TASKS.forEach(([key], idx) => {
        const v = firstNum(r[idx + 1]);
        if (v !== undefined) m[key] = round(v, 2);
      });
      if (Object.keys(m).length > 0) {
        const full = MODEL_MAP[raw] ?? raw;
        taskByModel.set(normKey(full), m);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^Human\b/i.test(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const ave = firstNum(r[2]);
      const obs = firstNum(r[3]);
      const topo = firstNum(r[4]);
      const symb = firstNum(r[5]);
      const caus = firstNum(r[6]);
      const plan = firstNum(r[7]);
      if (ave !== undefined) metrics.unweightedAvg = round(ave, 2);
      if (obs !== undefined) metrics.observation = round(obs, 2);
      if (topo !== undefined) metrics.topology = round(topo, 2);
      if (symb !== undefined) metrics.symbolic = round(symb, 2);
      if (caus !== undefined) metrics.causality = round(caus, 2);
      if (plan !== undefined) metrics.planning = round(plan, 2);

      const full = MODEL_MAP[raw] ?? raw;
      const tasks = taskByModel.get(normKey(full));
      if (tasks) Object.assign(metrics, tasks);

      rows.push({
        model: guardSnapshot(full),
        score: round(score, 2),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`spatialbench-cognition: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
