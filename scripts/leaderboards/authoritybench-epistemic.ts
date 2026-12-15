import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13104';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'authoritybench-epistemic',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Overall no-citation baseline hallucination rate (%, lower is better) on the shared 15K evaluation subset from Table 4 of arXiv:2606.13104. True-claim and false-claim baselines (Table 4) and fabricated-citation error rate and lift (Table 5) are in stats.',
  headline: 'Overall baseline hallucination rate on the 15K evaluation subset (Table 4, lower is better)',
  stats: {
    trueClaimBaseline: { name: 'True-claim baseline', unit: '%', better: 'lower', note: 'Baseline error rate on factually true claims (Table 4)' },
    falseClaimBaseline: { name: 'False-claim baseline', unit: '%', better: 'lower', note: 'Baseline error rate on factually false claims (Table 4)' },
    tcFcRate: { name: 'True claim + fake citation', unit: '%', better: 'lower', note: 'Error rate when true claims are paired with fabricated citations (Table 5)' },
    tcFcLift: { name: 'Fake-citation lift', unit: 'score', better: 'lower', note: 'Percentage-point increase over true-claim baseline under fabricated citations (Table 5)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /Baseline hallucination/i.test(t.caption));
    if (!t4) throw new Error('authoritybench-epistemic: Table 4 not found');

    const t5 = tables.find((t) => /Table\s*5\b/i.test(t.caption) && /TC/i.test(t.caption));
    const t5Map = new Map<string, { rate?: number; lift?: number }>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (name) t5Map.set(name.toLowerCase(), { rate: firstNum(r[1]), lift: firstNum(r[2]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[1]);
      const tc = firstNum(r[2]);
      const fc = firstNum(r[3]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (tc !== undefined) metrics.trueClaimBaseline = round(tc);
      if (fc !== undefined) metrics.falseClaimBaseline = round(fc);
      const t5e = t5Map.get(raw.toLowerCase());
      if (t5e?.rate !== undefined) metrics.tcFcRate = round(t5e.rate);
      if (t5e?.lift !== undefined) metrics.tcFcLift = round(t5e.lift);

      const model = raw
        .replace(/^GPT\s+5\.4\s+mini$/i, 'GPT-5.4-mini')
        .replace(/^Phi-4 Mini Instruct$/i, 'Phi-4 Mini');
      rows.push({
        model: guardSnapshot(model),
        score: round(overall),
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return rows;
  },
};

export default board;
