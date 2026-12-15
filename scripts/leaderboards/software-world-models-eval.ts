import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.27406';

// Exact model identifiers verified from the "Models." paragraph in Section 3.
const MODEL_MAP: Record<string, string> = {
  'gpt-5.5': 'GPT-5.5',
  'gpt-5.4': 'GPT-5.4',
  'gpt-5.2': 'GPT-5.2',
  'gpt-5-mini': 'GPT-5 Mini',
  'gpt-oss-120b': 'gpt-oss-120b',
  'claude-opus-4-7': 'Claude Opus 4.7',
  'claude-sonnet-4-6': 'Claude Sonnet 4.6',
  'claude-haiku-4-5': 'Claude Haiku 4.5',
  'Qwen3.5-397B': 'Qwen3.5-397B-A17B',
  'Qwen3-235B': 'Qwen3-235B-A22B-Instruct',
  'Qwen3-30B': 'Qwen3-30B-A3B-Instruct',
  'CWM': 'Code World Model (CWM)',
};

export default {
  benchmark: 'software-world-models-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Towards Evaluation of Implicit Software World Models in Coding LLMs (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 through 5.`,
  headline:
    'Test-failure prediction F1 score (%, scaled from 0 to 1) from Table 1, joined with memory and time profiler hotspot ranking metrics from Tables 4 and 5 in parts and precision, recall, and resource calibration errors from Tables 1 through 3 in stats.',
  parts: {
    memMethodNdcg5: { name: 'Memory Profiler Method NDCG@5', group: 'Profiler Ranking' },
    memLineNdcg5: { name: 'Memory Profiler Line NDCG@5', group: 'Profiler Ranking' },
    timeMethodNdcg5: { name: 'Time Profiler Method NDCG@5', group: 'Profiler Ranking' },
    timeLineNdcg5: { name: 'Time Profiler Line NDCG@5', group: 'Profiler Ranking' },
  },
  stats: {
    testPrecision: { name: 'Test Failure Precision', unit: '%', better: 'higher' },
    testRecall: { name: 'Test Failure Recall', unit: '%', better: 'higher' },
    memSlope: { name: 'Peak Memory Calibration Slope', unit: 'score', better: 'higher' },
    memMae: { name: 'Peak Memory Log10 MAE', unit: 'score', better: 'lower' },
    timeSlope: { name: 'Wall-Time Calibration Slope', unit: 'score', better: 'higher' },
    timeMae: { name: 'Wall-Time Log10 MAE', unit: 'score', better: 'lower' },
    memMethodExec: { name: 'Memory Profiler Method Exec Rate', unit: '%', better: 'higher' },
    timeMethodExec: { name: 'Time Profiler Method Exec Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table 1\b/i.test(t.caption) && /Test failure prediction/i.test(t.caption));
    const t2 = tables.find((t) => /Table 2\b/i.test(t.caption) && /Peak memory/i.test(t.caption));
    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /Wall-time/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\b/i.test(t.caption) && /Memory-profiler/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5\b/i.test(t.caption) && /Time-profiler/i.test(t.caption));
    if (!t1) throw new Error('software-world-models-eval: Table 1 not found');

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    const getRec = (m: string) => {
      let r = byModel.get(m);
      if (!r) {
        r = { metrics: {} };
        byModel.set(m, r);
      }
      return r;
    };

    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const prec = firstNum(r[1]);
      const recVal = firstNum(r[2]);
      const f1 = firstNum(r[3]);
      if (f1 === undefined) continue;
      const entry = getRec(raw);
      entry.score = round(f1 * 100, 1);
      if (prec !== undefined) entry.metrics.testPrecision = round(prec * 100, 1);
      if (recVal !== undefined) entry.metrics.testRecall = round(recVal * 100, 1);
    }

    if (t2) {
      for (const r of t2.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || !byModel.has(raw)) continue;
        const slope = firstNum(r[1]);
        const mae = firstNum(r[3]);
        const entry = getRec(raw);
        if (slope !== undefined) entry.metrics.memSlope = round(slope, 3);
        if (mae !== undefined) entry.metrics.memMae = round(mae, 3);
      }
    }

    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || !byModel.has(raw)) continue;
        const slope = firstNum(r[1]);
        const mae = firstNum(r[3]);
        const entry = getRec(raw);
        if (slope !== undefined) entry.metrics.timeSlope = round(slope, 3);
        if (mae !== undefined) entry.metrics.timeMae = round(mae, 3);
      }
    }

    if (t4) {
      for (const r of t4.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || !byModel.has(raw)) continue;
        const mExec = firstNum(r[1]);
        const mNdcg = firstNum(r[2]);
        const lNdcg = firstNum(r[5]);
        const entry = getRec(raw);
        if (mExec !== undefined) entry.metrics.memMethodExec = round(mExec * 100, 1);
        if (mNdcg !== undefined) entry.metrics.memMethodNdcg5 = round(mNdcg * 100, 1);
        if (lNdcg !== undefined) entry.metrics.memLineNdcg5 = round(lNdcg * 100, 1);
      }
    }

    if (t5) {
      for (const r of t5.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || !byModel.has(raw)) continue;
        const mExec = firstNum(r[1]);
        const mNdcg = firstNum(r[2]);
        const lNdcg = firstNum(r[5]);
        const entry = getRec(raw);
        if (mExec !== undefined) entry.metrics.timeMethodExec = round(mExec * 100, 1);
        if (mNdcg !== undefined) entry.metrics.timeMethodNdcg5 = round(mNdcg * 100, 1);
        if (lNdcg !== undefined) entry.metrics.timeLineNdcg5 = round(lNdcg * 100, 1);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, entry] of byModel) {
      if (entry.score === undefined) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: entry.score,
        metrics: entry.metrics,
      });
    }

    if (rows.length < 12) throw new Error(`software-world-models-eval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
