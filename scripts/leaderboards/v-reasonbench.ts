import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.16668';

// Leave Vidu-Q2 and Hailuo-02 unmapped to specific tiers because the paper does not specify Pro vs Standard/Turbo.
const MODEL_MAP: Record<string, string> = {
  'Seedance-1.0-Lite': 'Seedance v1 Lite',
  'Kling-2.5-Turbo-Pro': 'Kling 2.5 Turbo',
  'Sora-2': 'Sora 2',
  'Vidu-Q2': 'Vidu-Q2 (tier unspecified)',
  'Hailuo-02': 'Hailuo-02 (tier unspecified)',
};

const TASK_KEYS: Record<string, [string, string]> = {
  'Arithmetic Operation': ['arithmeticOperation', 'Arithmetic Operation'],
  'Code Execution': ['codeExecution', 'Code Execution'],
  'Sudoku': ['sudoku', 'Sudoku'],
  'Tic-Tac-Toe': ['ticTacToe', 'Tic-Tac-Toe'],
  'Shape Fitting': ['shapeFitting', 'Shape Fitting'],
  'Visual Symmetry': ['visualSymmetry', 'Visual Symmetry'],
  'Color Connection': ['colorConnection', 'Color Connection'],
  'Sequence Completion': ['sequenceCompletion', 'Sequence Completion'],
  'Analogy Solving': ['analogySolving', 'Analogy Solving'],
  'Rule Following': ['ruleFollowing', 'Rule Following'],
  'Block Sliding': ['blockSliding', 'Block Sliding'],
  'Communicating Vessels': ['communicatingVessels', 'Communicating Vessels'],
  'Temperature-Induced Deformation': ['temperatureDeformation', 'Temperature-Induced Deformation'],
};

export default {
  benchmark: 'v-reasonbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from V-ReasonBench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'V-ReasonBench macro-average pass@5 accuracy (%) across four reasoning dimensions from Table 2, with per-dimension and per-task pass@5 accuracies from Tables 2 and 3 in parts.',
  parts: {
    structuredProblemSolving: { name: 'Structured Problem-Solving', group: 'Dimension' },
    spatialCognition: { name: 'Spatial Cognition', group: 'Dimension' },
    patternInference: { name: 'Pattern-based Inference', group: 'Dimension' },
    physicalDynamics: { name: 'Physical Dynamics', group: 'Dimension' },
    ...Object.fromEntries(Object.values(TASK_KEYS).map(([k, name]) => [k, { name, group: 'Task' }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Model-level overall/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /Complete pass@5/i.test(x.caption));
    if (!t2 || !t3) throw new Error('v-reasonbench: Tables 2 or 3 not found');

    const t3Header = t3.rows[0] ?? [];
    const taskByModel = new Map<string, Record<string, number>>();
    for (let c = 2; c < t3Header.length; c++) {
      const mName = (t3Header[c] ?? '').trim();
      if (!mName) continue;
      const m: Record<string, number> = {};
      for (const r of t3.rows.slice(1)) {
        const taskName = (r[1] ?? '').trim();
        const entry = TASK_KEYS[taskName];
        if (!entry) continue;
        const v = firstNum(r[c]);
        if (v !== undefined) m[entry[0]] = round(v, 2);
      }
      taskByModel.set(mName, m);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      const sp = firstNum(r[1]);
      const sc = firstNum(r[2]);
      const pi = firstNum(r[3]);
      const pd = firstNum(r[4]);
      if (sp !== undefined) metrics.structuredProblemSolving = round(sp, 2);
      if (sc !== undefined) metrics.spatialCognition = round(sc, 2);
      if (pi !== undefined) metrics.patternInference = round(pi, 2);
      if (pd !== undefined) metrics.physicalDynamics = round(pd, 2);

      const tasks = taskByModel.get(raw);
      if (tasks) Object.assign(metrics, tasks);

      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`v-reasonbench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
