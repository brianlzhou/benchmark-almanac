import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.00596';

const MODEL_MAP: Record<string, string> = {
  'Llama 3.3': 'Llama-3.3-70B-Instruct',
};

export default {
  benchmark: 'journeybench-customer-support',
  static: 'paper',
  harnesses: 'system',
  reference: ['Static-Prompt-Agent'],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from JourneyBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 3.`,
  headline: 'JourneyBench average User Journey Coverage Score (UJCS, scaled to %) across 703 multi-step customer support conversations for Static-Prompt-Agent and Dynamic-Prompt-Agent from Tables 2 and 3.',
  parts: {
    ecommerce: { name: 'E-commerce', group: 'Domain' },
    loanApplication: { name: 'Loan Application', group: 'Domain' },
    telecommunications: { name: 'Telecommunications', group: 'Domain' },
    correctContext: { name: 'Correct Context', group: 'Scenario' },
    failingFunction: { name: 'Failing Function', group: 'Scenario' },
    missingParameter: { name: 'Missing Parameter', group: 'Scenario' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /scenario types/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /customer service domains/i.test(x.caption));
    if (!t3) throw new Error('journeybench-customer-support: Table 3 not found');

    const scenMap = new Map<string, { spa: [number?, number?, number?]; dpa: [number?, number?, number?] }>();
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        scenMap.set(raw, {
          spa: [firstNum(r[1]), firstNum(r[2]), firstNum(r[3])],
          dpa: [firstNum(r[4]), firstNum(r[5]), firstNum(r[6])],
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const scen = scenMap.get(raw);

      const spaAvg = firstNum(r[4]);
      if (spaAvg !== undefined) {
        const metrics: Record<string, number> = {};
        const ec = firstNum(r[1]); if (ec !== undefined) metrics.ecommerce = round(ec * 100, 1);
        const la = firstNum(r[2]); if (la !== undefined) metrics.loanApplication = round(la * 100, 1);
        const tc = firstNum(r[3]); if (tc !== undefined) metrics.telecommunications = round(tc * 100, 1);
        if (scen?.spa[0] !== undefined) metrics.correctContext = round(scen.spa[0] * 100, 1);
        if (scen?.spa[1] !== undefined) metrics.failingFunction = round(scen.spa[1] * 100, 1);
        if (scen?.spa[2] !== undefined) metrics.missingParameter = round(scen.spa[2] * 100, 1);
        rows.push({ model, harness: 'Static-Prompt-Agent', score: round(spaAvg * 100, 1), metrics });
      }

      const dpaAvg = firstNum(r[8]);
      if (dpaAvg !== undefined) {
        const metrics: Record<string, number> = {};
        const ec = firstNum(r[5]); if (ec !== undefined) metrics.ecommerce = round(ec * 100, 1);
        const la = firstNum(r[6]); if (la !== undefined) metrics.loanApplication = round(la * 100, 1);
        const tc = firstNum(r[7]); if (tc !== undefined) metrics.telecommunications = round(tc * 100, 1);
        if (scen?.dpa[0] !== undefined) metrics.correctContext = round(scen.dpa[0] * 100, 1);
        if (scen?.dpa[1] !== undefined) metrics.failingFunction = round(scen.dpa[1] * 100, 1);
        if (scen?.dpa[2] !== undefined) metrics.missingParameter = round(scen.dpa[2] * 100, 1);
        rows.push({ model, harness: 'Dynamic-Prompt-Agent', score: round(dpaAvg * 100, 1), metrics });
      }
    }
    if (rows.length < 8) throw new Error(`journeybench-customer-support: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
