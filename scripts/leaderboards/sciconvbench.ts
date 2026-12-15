import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.18630';

const DOMAIN_KEY: Record<string, string> = {
  'Fluid mechanics': 'Fluid',
  'Solid mechanics': 'Solid',
  'Materials science': 'Materials',
  PDEs: 'Pde',
};

function mean(vals: number[]): number | undefined {
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
}

export default {
  benchmark: 'sciconvbench',
  static: 'paper',
  costPer: 'run',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SciConvBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 3, 4, and 8.`,
  headline:
    'Unweighted mean Final Resolution Rate (FRR, %) across all four scientific domains and both clarification regimes (disambiguation in Table 3 and inconsistency resolution in Table 4), with per-domain FRRs in parts, macro CGRR and regime averages in stats, and total API run cost from Table 8.',
  parts: {
    disambFluid: { name: 'Fluid Mechanics', group: 'Disambiguation' },
    disambSolid: { name: 'Solid Mechanics', group: 'Disambiguation' },
    disambMaterials: { name: 'Materials Science', group: 'Disambiguation' },
    disambPde: { name: 'PDEs', group: 'Disambiguation' },
    inconsFluid: { name: 'Fluid Mechanics', group: 'Inconsistency Resolution' },
    inconsSolid: { name: 'Solid Mechanics', group: 'Inconsistency Resolution' },
    inconsMaterials: { name: 'Materials Science', group: 'Inconsistency Resolution' },
    inconsPde: { name: 'PDEs', group: 'Inconsistency Resolution' },
  },
  stats: {
    disambFrr: { name: 'Disambiguation Mean FRR', unit: '%', better: 'higher' },
    disambCgrr: { name: 'Disambiguation Mean CGRR', unit: '%', better: 'higher' },
    inconsFrr: { name: 'Inconsistency Resolution Mean FRR', unit: '%', better: 'higher' },
    inconsCgrr: { name: 'Inconsistency Resolution Mean CGRR', unit: '%', better: 'higher' },
    overallCgrr: { name: 'Overall Mean CGRR', unit: '%', better: 'higher' },
    avgAssumptionRate: { name: 'Mean Assumption Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);

    const t3 = tables.find(
      (t) => /Table 3\b/i.test(t.caption) && /disambiguation/i.test(t.caption),
    );
    const t4 = tables.find(
      (t) => /Table 4\b/i.test(t.caption) && /inconsistency resolution/i.test(t.caption),
    );
    const t8 = tables.find(
      (t) => /Table 8\b/i.test(t.caption) && /API cost/i.test(t.caption),
    );
    if (!t3 || !t4 || !t8) throw new Error('sciconvbench: required tables not found');

    type Entry = {
      disambFrr: Record<string, number>;
      inconsFrr: Record<string, number>;
      disambCgrr: number[];
      inconsCgrr: number[];
      ar: number[];
      cost?: number;
    };
    const byModel = new Map<string, Entry>();
    const ensure = (m: string): Entry => {
      let e = byModel.get(m);
      if (!e) {
        e = { disambFrr: {}, inconsFrr: {}, disambCgrr: [], inconsCgrr: [], ar: [] };
        byModel.set(m, e);
      }
      return e;
    };

    for (const r of t3.rows.slice(1)) {
      const dom = DOMAIN_KEY[(r[0] ?? '').trim()];
      const model = (r[1] ?? '').trim();
      const frr = firstNum(r[2]);
      const cgrr = firstNum(r[3]);
      const ar = firstNum(r[8]);
      if (!dom || !model || frr === undefined) continue;
      const e = ensure(model);
      e.disambFrr[`disamb${dom}`] = frr;
      if (cgrr !== undefined) e.disambCgrr.push(cgrr);
      if (ar !== undefined) e.ar.push(ar);
    }

    for (const r of t4.rows.slice(1)) {
      const dom = DOMAIN_KEY[(r[0] ?? '').trim()];
      const model = (r[1] ?? '').trim();
      const frr = firstNum(r[2]);
      const cgrr = firstNum(r[3]);
      const ar = firstNum(r[8]);
      if (!dom || !model || frr === undefined) continue;
      const e = ensure(model);
      e.inconsFrr[`incons${dom}`] = frr;
      if (cgrr !== undefined) e.inconsCgrr.push(cgrr);
      if (ar !== undefined) e.ar.push(ar);
    }

    for (const r of t8.rows.slice(2)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Agent total/i.test(model)) continue;
      const c1 = firstNum(r[5]);
      const c2 = firstNum(r[8]);
      const e = byModel.get(model);
      if (e && c1 !== undefined && c2 !== undefined) {
        e.cost = round(c1 + c2, 2);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, e] of byModel.entries()) {
      const dVals = Object.values(e.disambFrr);
      const iVals = Object.values(e.inconsFrr);
      const allFrr = [...dVals, ...iVals];
      const overall = mean(allFrr);
      if (overall === undefined || allFrr.length < 8) continue;

      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(e.disambFrr)) metrics[k] = round(v, 2);
      for (const [k, v] of Object.entries(e.inconsFrr)) metrics[k] = round(v, 2);

      const mDFrr = mean(dVals);
      const mDCgrr = mean(e.disambCgrr);
      const mIFrr = mean(iVals);
      const mICgrr = mean(e.inconsCgrr);
      const mAllCgrr = mean([...e.disambCgrr, ...e.inconsCgrr]);
      const mAr = mean(e.ar);

      if (mDFrr !== undefined) metrics.disambFrr = round(mDFrr, 2);
      if (mDCgrr !== undefined) metrics.disambCgrr = round(mDCgrr, 2);
      if (mIFrr !== undefined) metrics.inconsFrr = round(mIFrr, 2);
      if (mICgrr !== undefined) metrics.inconsCgrr = round(mICgrr, 2);
      if (mAllCgrr !== undefined) metrics.overallCgrr = round(mAllCgrr, 2);
      if (mAr !== undefined) metrics.avgAssumptionRate = round(mAr, 2);

      rows.push({
        model: guardSnapshot(rawModel),
        score: round(overall, 2),
        ...(e.cost !== undefined ? { cost: e.cost } : {}),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`sciconvbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
