// TemporalBench evaluates time-series agents and language models across four tiers (T1 to T4) over multi-domain benchmarks.
// Reads data/results.json from Melady/TemporalBench_Leaderboard and reproduces load_results.py's official V1.0 four-domain weighted overall T1/T3/T4 accuracy (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/Melady/TemporalBench_Leaderboard';
const FEED = `${SPACE}/raw/main/data/results.json`;

// Exact MCQ question counts from Melady/TemporalBench_Leaderboard/src/leaderboard/load_results.py.
const V1_0_WEIGHTS: Record<string, Record<string, number>> = {
  MIMIC: { T1: 188, T2: 141, T3: 239, T4: 141 },
  PSML: { T1: 200, T2: 150, T3: 250, T4: 150 },
  CausalChambers: { T1: 150, T2: 150, T3: 250, T4: 150 },
  FreshRetailNet: { T1: 176, T2: 132, T3: 176, T4: 132 },
};
const M5_WEIGHTS: Record<string, number> = { T1: 200, T2: 144, T3: 100, T4: 144 };

type RecordRow = Record<string, unknown>;

function weightedAvg(row: RecordRow, cols: [string, number][]): number | undefined {
  let sum = 0;
  let wSum = 0;
  for (const [col, w] of cols) {
    const v = row[col];
    if (typeof v === 'number' && Number.isFinite(v)) {
      sum += v * w;
      wSum += w;
    }
  }
  return wSum > 0 ? sum / wSum : undefined;
}

const board: Leaderboard = {
  benchmark: 'temporalbench-2026',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space results JSON, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Official V1.0 four-domain weighted accuracy across T1, T3, and T4 MCQ tasks (%), matching load_results.py so all 17 entries share identical domain coverage, with per-tier and V1.1 M5 accuracy in parts.',
  harnesses: 'system',
  reference: ['Single LLM'],
  parts: {
    t1Acc: { name: 'T1 Historical Interpretation', group: 'Task tier' },
    t2Acc: { name: 'T2 Context-Free Forecasting', group: 'Task tier' },
    t3Acc: { name: 'T3 Contextual Temporal Reasoning', group: 'Task tier' },
    t4Acc: { name: 'T4 Event-Conditioned Prediction', group: 'Task tier' },
    v11CoreAcc: { name: 'V1.1 Five-Domain T1/T3/T4 Accuracy', group: 'Version' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<RecordRow[]>(FEED);
    const v10CoreCols: [string, number][] = [];
    for (const [dom, tw] of Object.entries(V1_0_WEIGHTS)) {
      for (const t of ['T1', 'T3', 'T4']) v10CoreCols.push([`${dom}_${t}_acc`, tw[t]]);
    }
    const v11CoreCols: [string, number][] = [
      ...v10CoreCols,
      ['M5_T1_acc', M5_WEIGHTS.T1],
      ['M5_T3_acc', M5_WEIGHTS.T3],
      ['M5_T4_acc', M5_WEIGHTS.T4],
    ];

    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      const baseModel = String(r.base_model ?? '').trim();
      const agent = String(r.agent_name ?? '').trim();
      if (!baseModel || !agent) continue;

      // Require complete V1.0 T1/T3/T4 coverage for the headline score.
      const hasAllV10 = v10CoreCols.every(([col]) => typeof r[col] === 'number' && Number.isFinite(r[col] as number));
      if (!hasAllV10) continue;
      const core = weightedAvg(r, v10CoreCols);
      if (core === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const t of ['T1', 'T2', 'T3', 'T4']) {
        const cols: [string, number][] = Object.entries(V1_0_WEIGHTS).map(([d, tw]) => [`${d}_${t}_acc`, tw[t]]);
        const val = weightedAvg(r, cols);
        if (val !== undefined) metrics[`${t.toLowerCase()}Acc`] = round(val * 100, 2);
      }
      const hasAllV11 = v11CoreCols.every(([col]) => typeof r[col] === 'number' && Number.isFinite(r[col] as number));
      if (hasAllV11) {
        const v11 = weightedAvg(r, v11CoreCols);
        if (v11 !== undefined) metrics.v11CoreAcc = round(v11 * 100, 2);
      }

      rows.push({
        model: guardSnapshot(baseModel),
        harness: agent,
        score: round(core * 100, 2),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`TemporalBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
