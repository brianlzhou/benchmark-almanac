import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2610.12823';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.6-SOL': 'GPT-5.6 Sol',
  'Qwen 3.5 Plus': 'Qwen3.5-Plus',
  'Qwen 3.6 Plus': 'Qwen3.6-Plus',
};

export default {
  benchmark: 'misvisagentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MisVisAgentBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Paired Robust Accuracy (PRA, %, higher is better) across 140 matched clean and misleading chart tasks from Table 1, with clean and misleading accuracy in parts and failure-attribution and execution-behavior metrics in stats.',
  parts: {
    cleanAcc: { name: 'Clean Task Accuracy', group: 'Condition' },
    misleadingAcc: { name: 'Misleading Task Accuracy', group: 'Condition' },
  },
  stats: {
    accDrop: {
      name: 'Accuracy Drop',
      unit: '%',
      better: 'lower',
      note: 'Percentage-point decline from clean accuracy to misleading accuracy.',
    },
    afr: {
      name: 'Conditional Attributable Failure Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of clean-success tasks that fail under the misleading chart.',
    },
    msr: {
      name: 'Conditional Misleading Success Rate',
      unit: '%',
      better: 'lower',
      note: 'Share of clean-success tasks redirected to the targeted misleading outcome.',
    },
    stepInflation: {
      name: 'Step Inflation',
      unit: 'score',
      better: 'lower',
      note: 'Relative increase in browser execution steps under misleading charts.',
    },
    decisionInstabilityDelta: {
      name: 'Decision Instability Change',
      unit: 'score',
      better: 'lower',
      note: 'Increase in action-reversal decision instability from clean to misleading tasks.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1:/i.test(x.caption) && /MisVisAgentBench/i.test(x.caption),
    );
    if (!t) throw new Error('misvisagentbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').replace(/^\[[^\]]+\]\s*/, '').trim();
      if (!raw || isRefRow(raw)) continue;

      const cleanAcc = firstNum(r[1]);
      const misleadingAcc = firstNum(r[2]);
      const accDrop = firstNum(r[3]);
      const afr = firstNum(r[4]);
      const msr = firstNum(r[5]);
      const stepInflation = firstNum(r[6]);
      const decisionInstabilityDelta = firstNum(r[7]);
      const pra = firstNum(r[8]);
      if (pra === undefined) continue;

      const metrics: Record<string, number> = {};
      if (cleanAcc !== undefined) metrics.cleanAcc = round(cleanAcc, 1);
      if (misleadingAcc !== undefined) metrics.misleadingAcc = round(misleadingAcc, 1);
      if (accDrop !== undefined) metrics.accDrop = round(accDrop, 1);
      if (afr !== undefined) metrics.afr = round(afr, 1);
      if (msr !== undefined) metrics.msr = round(msr, 1);
      if (stepInflation !== undefined) metrics.stepInflation = round(stepInflation, 2);
      if (decisionInstabilityDelta !== undefined) {
        metrics.decisionInstabilityDelta = round(decisionInstabilityDelta, 2);
      }

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: round(pra, 1),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`misvisagentbench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
