import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.07899';

const leaderboard: Leaderboard = {
  benchmark: 'telemetrysuffbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Full-view faulty component localization accuracy (%) on multi-component agent execution traces (Table II)',
  terms: `Scores parsed from Tables II and IV of the TelemetrySuffBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    p0Far: { name: 'P0 FAR on Rich-Ambiguous', unit: '%', better: 'lower' },
    p3Far: { name: 'P3 FAR on Rich-Ambiguous', unit: '%', better: 'lower' },
    farDelta: { name: 'P3 minus P0 FAR (pp)', better: 'lower', note: 'Table IV reports the paired difference in percentage points.' },
    stepAcc: { name: 'Step Acc', note: 'Faulty step localization accuracy (%)', unit: '%', better: 'higher' },
    typeF1: { name: 'Type F1', note: 'Fault-type Macro-F1 (%)', unit: '%', better: 'higher' },
    detF1: { name: 'Det. F1', note: 'Fault detection F1 (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /TABLE\s+II\b/i.test(tbl.caption) && tbl.rows.some((r) => /Det\.\s*F1/i.test(r.join(' '))));
    if (!t) throw new Error('telemetrysuffbench: Table II not found');

    const far = tables.find(t => /^TABLE IV:/.test(t.caption) &&
      t.rows[0]?.slice(1, 4).join('|') === 'P0 FAR [95% CI]|P3 FAR [95% CI]|Δ FAR [95% CI]');
    if (!far) throw new Error('telemetrysuffbench: Table IV missing');
    const contrasts = new Map<string, Record<string, number>>();
    for (const r of far.rows.slice(1)) {
      const values: Record<string, number> = {};
      for (const [j, key] of ['p0Far', 'p3Far', 'farDelta'].entries()) {
        const m = r[j + 1].replace(/\s+/g, '').match(/^([+-]?\d+(?:\.\d+)?)\[([+-]?\d+(?:\.\d+)?),([+-]?\d+(?:\.\d+)?)\]$/);
        if (!m) throw new Error('telemetrysuffbench: invalid FAR interval');
        values[key] = Number(m[1]);
        values[key + 'Low'] = Number(m[2]);
        values[key + 'High'] = Number(m[3]);
      }
      contrasts.set(r[0], values);
    }
    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 5) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|stage-collapse)/i.test(raw)) continue;
      const comp = firstNum(r[3] ?? '');
      if (comp === undefined) continue;

      const metrics: Record<string, number> = { ...contrasts.get(r[0]) };
      const detF1 = firstNum(r[1] ?? '');
      const typeF1 = firstNum(r[2] ?? '');
      const stepAcc = firstNum(r[4] ?? '');
      if (stepAcc !== undefined) metrics.stepAcc = round2(stepAcc);
      if (typeF1 !== undefined) metrics.typeF1 = round2(typeF1);
      if (detF1 !== undefined) metrics.detF1 = round2(detF1);

      out.push({
        model: raw,
        score: round2(comp),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
