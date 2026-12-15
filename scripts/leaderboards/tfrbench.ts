import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'tfrbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.05364',
  feed: 'https://arxiv.org/html/2604.05364',
  terms: 'Tables 9 and 10 from the TFRBench paper (arXiv:2604.05364, CC BY 4.0).',
  headline: 'Mean LLM-as-a-judge reasoning quality score (% of 5-point scale, scaled x20) averaged across all 10 forecasting datasets and 4 rubric criteria under Reasoning and Event Forecast plus Reasoning settings.',
  parts: {
    domainRelevance: 'Domain Relevance',
    forecastCorrectness: 'Forecasting Correctness',
    eventRelevance: 'Event Relevance',
    logicConsistency: 'Logic-to-Number Consistency',
  },
  stats: {
    meanRawScore: { name: 'Mean Judge Score (raw 1 to 5)', unit: 'score', better: 'higher' },
    meanMase: { name: 'Mean MASE across 10 datasets', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.05364');
    const tables = parseLtxTables(html);
    const t9 = tables.find((x) => /Table\s+9\b/i.test(x.caption) && /LLM-as-a-Judge Results/i.test(x.caption));
    const t10 = tables.find((x) => /Table\s+10\b/i.test(x.caption) && /Numerical Performance Evaluation/i.test(x.caption));
    if (!t9) throw new Error('TFRBench Table 9 not found');

    type Acc = { dom: number[]; fcst: number[]; evt: number[]; logic: number[] };
    const agg = new Map<string, { name: string; reasoning: Acc; event: Acc }>();
    const newAcc = (): Acc => ({ dom: [], fcst: [], evt: [], logic: [] });

    for (const r of t9.rows.slice(2)) {
      const name = r[1]?.trim() ?? '';
      if (!name || /^Models$/i.test(name)) continue;
      const vals = r.slice(2, 10).map((c) => firstNum(c));
      if (vals.length !== 8 || vals.some((v) => v === undefined)) continue;
      const [rDom, rFcst, rEvt, rLog, eDom, eFcst, eEvt, eLog] = vals as number[];
      const k = name.toLowerCase();
      const entry = agg.get(k) ?? { name, reasoning: newAcc(), event: newAcc() };
      entry.reasoning.dom.push(rDom);
      entry.reasoning.fcst.push(rFcst);
      entry.reasoning.evt.push(rEvt);
      entry.reasoning.logic.push(rLog);
      entry.event.dom.push(eDom);
      entry.event.fcst.push(eFcst);
      entry.event.evt.push(eEvt);
      entry.event.logic.push(eLog);
      agg.set(k, entry);
    }

    const maseMap = new Map<string, { reasoning: number[]; event: number[] }>();
    if (t10) {
      for (const r of t10.rows.slice(2)) {
        const name = r[1]?.trim() ?? '';
        if (!name || /^(?:Models|ARIMA|TimesFM|Chronos)/i.test(name)) continue;
        const rMase = firstNum(r[5]);
        const eMase = firstNum(r[7]);
        const k = name.toLowerCase();
        const e = maseMap.get(k) ?? { reasoning: [], event: [] };
        if (rMase !== undefined) e.reasoning.push(rMase);
        if (eMase !== undefined) e.event.push(eMase);
        maseMap.set(k, e);
      }
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const [k, v] of agg) {
      if (v.reasoning.dom.length !== 10 || v.event.dom.length !== 10) continue;
      const model = guardSnapshot(v.name);
      const mase = maseMap.get(k);
      for (const [setting, acc, maseList] of [
        ['reasoning', v.reasoning, mase?.reasoning],
        ['event-forecast-reasoning', v.event, mase?.event],
      ] as const) {
        const d = avg(acc.dom);
        const f = avg(acc.fcst);
        const e = avg(acc.evt);
        const l = avg(acc.logic);
        const rawMean = (d + f + e + l) / 4;
        const meanMase = maseList && maseList.length === 10 ? round(avg(maseList), 3) : undefined;
        rows.push({
          model,
          setting,
          score: round(rawMean * 20, 2),
          metrics: {
            domainRelevance: round(d * 20, 2),
            forecastCorrectness: round(f * 20, 2),
            eventRelevance: round(e * 20, 2),
            logicConsistency: round(l * 20, 2),
            meanRawScore: round(rawMean, 3),
            ...(meanMase !== undefined ? { meanMase } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
