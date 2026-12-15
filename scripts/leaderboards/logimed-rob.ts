import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2609.11185';

const MODEL_MAP: Record<string, string> = {
  'GPT 5.1': 'GPT-5.1',
  'Llama 3.3 70B': 'Llama 3.3 70B Instruct',
  'Qwen3 32B': 'Qwen3-32B',
  'DeepSeek V3.2': 'DeepSeek-V3.2',
  'Baichuan M2': 'Baichuan-M2-32B',
  'Baichuan M3': 'Baichuan-M3-235B',
};

// Tables 9–10 compare two kinds of domain accuracy. Neither is the end-to-end score.
const accuracyStats: NonNullable<Leaderboard['stats']> = {};
for (const scope of ['Overall', 'D1', 'D2', 'D3', 'D4', 'D5']) {
  accuracyStats['ruleAcc' + scope] = { name: scope + ' rule-guided accuracy', unit: '%', better: 'higher' };
  accuracyStats['directAcc' + scope] = { name: scope + ' direct prediction accuracy', unit: '%', better: 'higher' };
}

export default {
  benchmark: 'logimed-rob',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LogiMed-RoB (arXiv:${ARXIV}) HTML Tables 3, 4, 9 and 10, licensed under CC BY 4.0.`,
  headline:
    'End-to-end complete hierarchical logical consistency rate (E2E, %) across Cochrane RoB 2.0 assessments from Table 4, with per-domain logical fidelity from Table 3 in parts and level-wise consistency and evidential failure rates in stats.',
  parts: {
    d1Lf: { name: 'Domain 1 Logical Fidelity', group: 'RoB 2.0 Domain' },
    d2Lf: { name: 'Domain 2 Logical Fidelity', group: 'RoB 2.0 Domain' },
    d3Lf: { name: 'Domain 3 Logical Fidelity', group: 'RoB 2.0 Domain' },
    d4Lf: { name: 'Domain 4 Logical Fidelity', group: 'RoB 2.0 Domain' },
    d5Lf: { name: 'Domain 5 Logical Fidelity', group: 'RoB 2.0 Domain' },
  },
  stats: {
    ...accuracyStats,
    atomicComplete: { name: 'Atomic Complete Consistency', unit: '%', better: 'higher' },
    domainComplete: { name: 'Domain Complete Consistency', unit: '%', better: 'higher' },
    globalComplete: { name: 'Global Complete Consistency', unit: '%', better: 'higher' },
    carOverall: { name: 'Atomic Condition-Aware Ratio (CAR)', unit: '%', better: 'higher' },
    lfOverall: { name: 'Domain Logical Fidelity (LF)', unit: '%', better: 'higher' },
    vr: { name: 'Aggregation Verification Rate (VR)', unit: '%', better: 'higher' },
    bgr: { name: 'Blind Guess Rate (BGR)', unit: '%', better: 'lower' },
    rfr: { name: 'Reasoning Failure Rate (RFR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table 3:/i.test(t.caption) && /HLC Metrics/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /Complete Consistency Rates/i.test(t.caption));
    if (!t4) throw new Error('logimed-rob: Table 4 not found');

    const t3ByModel = new Map<string, Record<string, number>>();
    if (t3) {
      for (const r of t3.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const carOverall = firstNum(r[4]);
        const d1Lf = firstNum(r[5]);
        const d2Lf = firstNum(r[6]);
        const d3Lf = firstNum(r[7]);
        const d4Lf = firstNum(r[8]);
        const d5Lf = firstNum(r[9]);
        const lfOverall = firstNum(r[10]);
        const vr = firstNum(r[11]);
        const bgr = firstNum(r[12]);
        const rfr = firstNum(r[13]);
        if (carOverall === undefined || lfOverall === undefined) continue;
        const m: Record<string, number> = {
          carOverall: round(carOverall, 2),
          lfOverall: round(lfOverall, 2),
        };
        if (d1Lf !== undefined) m.d1Lf = round(d1Lf, 2);
        if (d2Lf !== undefined) m.d2Lf = round(d2Lf, 2);
        if (d3Lf !== undefined) m.d3Lf = round(d3Lf, 2);
        if (d4Lf !== undefined) m.d4Lf = round(d4Lf, 2);
        if (d5Lf !== undefined) m.d5Lf = round(d5Lf, 2);
        if (vr !== undefined) m.vr = round(vr, 2);
        if (bgr !== undefined) m.bgr = round(bgr, 2);
        if (rfr !== undefined) m.rfr = round(rfr, 2);
        t3ByModel.set(raw, m);
      }
    }

    const accuracy = new Map<string, Record<string, number>>();
    for (const table of tables.filter((x) => /^Table (9|10):/.test(x.caption) && /Rule-Guided Deduction/.test(x.caption))) {
      if (table.rows[0].join('|') !== 'Model|Domain|Logical Acc.|95% CI|LLM Acc.|95% CI') throw new Error('LogiMed accuracy columns changed');
      for (const r of table.rows.slice(1)) {
        if (!/^(D[1-5]|Overall)$/.test(r[1])) continue;
        const values = accuracy.get(r[0]) ?? {};
        for (const [metric, col] of [['ruleAcc', 2], ['directAcc', 4]] as const) {
          const interval = r[col + 1].match(/^\[(0\.\d+), (0\.\d+)\]$/);
          const score = Number(r[col]);
          if (!interval || !/^0\.\d+$/.test(r[col]) || !(Number(interval[1]) <= score && score <= Number(interval[2]))) throw new Error('Invalid LogiMed accuracy interval');
          const key = metric + r[1];
          values[key] = round(score * 100, 2);
          values[key + 'Low'] = round(Number(interval[1]) * 100, 2);
          values[key + 'High'] = round(Number(interval[2]) * 100, 2);
        }
        accuracy.set(r[0], values);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const atomicComplete = firstNum(r[1]);
      const domainComplete = firstNum(r[2]);
      const globalComplete = firstNum(r[3]);
      const e2e = firstNum(r[4]);
      if (e2e === undefined) continue;

      const metrics: Record<string, number> = { ...(t3ByModel.get(raw) ?? {}), ...accuracy.get(raw) };
      if (atomicComplete !== undefined) metrics.atomicComplete = round(atomicComplete, 2);
      if (domainComplete !== undefined) metrics.domainComplete = round(domainComplete, 2);
      if (globalComplete !== undefined) metrics.globalComplete = round(globalComplete, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: round(e2e, 2),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`logimed-rob: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
