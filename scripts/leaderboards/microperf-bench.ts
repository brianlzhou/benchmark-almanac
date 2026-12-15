import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Full base model names verified from Section 3 of arXiv:2610.29695
const MODEL_MAP: Record<string, string> = {
  GLM: 'GLM-5.2',
  Qwen: 'Qwen3.7-Max',
  DeepSeek: 'DeepSeek-V4-Pro',
};

const board: Leaderboard = {
  benchmark: 'microperf-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.29695',
  feed: 'https://arxiv.org/html/2610.29695',
  terms: 'Tables 9 and 10 from the MicroPerf-Bench paper (arXiv:2610.29695, CC BY 4.0).',
  harnesses: 'system',
  headline: 'Mean performance-degradation recovery score across 65 microservice regression instances over three independent runs.',
  stats: {
    runSd: { name: 'Run score SD', unit: '%', note: 'Standard deviation across three runs in percentage points.' },
    uplift: { name: 'Best@3 uplift', unit: '%', note: 'Reported gap in percentage points between best@3 and the mean.' },
    runRange: { name: 'Run score range', unit: '%', note: 'Difference between highest and lowest run means in percentage points.' },
    meanMinutes: { name: 'Mean duration per instance', unit: 'minutes', better: 'lower' },
    medianMinutes: { name: 'Median duration per instance', unit: 'minutes', better: 'lower' },
    budgetPct: { name: 'Mean time budget used', unit: '%', note: 'Share of the two-hour budget.' },
    billingMillions: { name: 'Billing-equivalent tokens per instance', unit: 'millions' },
    outputShare: { name: 'Output share of billing', unit: '%' },
    inputShare: { name: 'Uncached input share of billing', unit: '%' },
    cacheShare: { name: 'Cache-read share of billing', unit: '%' },
    scorePerMillion: { name: 'Score per million billing-equivalent tokens', unit: 'score', better: 'higher' },
    bestAt3: { name: 'Best@3 Recovery Score', unit: '%' },
    flaky: { name: 'Flaky Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.29695');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /nine configurations/i.test(t.caption));
    if (!tbl) throw new Error('MicroPerf-Bench Table 9 not found');
    const usage = tables.find((t) => /^Table\s+10\b/i.test(t.caption) && /Per-instance cost and duration/i.test(t.caption));
    if (!usage || usage.rows[1]?.[6] !== 'Avg.' || usage.rows[1]?.[7] !== 'Med.') throw new Error('MicroPerf-Bench duration columns changed');
    const byRun = new Map<string, Record<string, number>>();
    const keys = ['billingMillions', 'outputShare', 'inputShare', 'cacheShare', 'meanMinutes', 'medianMinutes', 'budgetPct', 'scorePerMillion'];
    for (const [scaffold, name, ...values] of usage.rows.slice(2)) {
      const key = JSON.stringify([scaffold, name]);
      if (byRun.has(key) || values.length !== keys.length) throw new Error('Unexpected Table 10 row for ' + key);
      const result: Record<string, number> = {};
      for (const [i, cell] of values.entries()) {
        if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('Invalid Table 10 number for ' + key);
        result[keys[i]] = Number(cell);
      }
      byRun.set(key, result);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const scaffold = r[0]?.trim() ?? '';
      const rawModel = r[1]?.trim() ?? '';
      if (!scaffold || !rawModel || /^Scaffold$/i.test(scaffold) || isRefRow(rawModel)) continue;
      const mean = firstNum(r[2]);
      const best3 = firstNum(r[5]);
      const flaky = firstNum(r[6]);
      if (mean === undefined) continue;
      const details = byRun.get(JSON.stringify([scaffold, rawModel]));
      if (!details) throw new Error('Missing MicroPerf-Bench Table 10 configuration');
      const uplift = r[5]?.match(/\(\+(\d+(?:\.\d+)?)\)$/);
      const sd = firstNum(r[3]);
      const range = firstNum(r[4]);
      rows.push({
        model: MODEL_MAP[rawModel] ?? guardSnapshot(rawModel),
        harness: scaffold,
        score: mean,
        trials: 3, // Table 9 specifies three independent runs per configuration.
        metrics: {
          ...details,
          ...(uplift ? { uplift: Number(uplift[1]) } : {}),
          ...(sd !== undefined ? { runSd: sd } : {}),
          ...(range !== undefined ? { runRange: range } : {}),
          ...(best3 !== undefined ? { bestAt3: best3 } : {}),
          ...(flaky !== undefined ? { flaky } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
