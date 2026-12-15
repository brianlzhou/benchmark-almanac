import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.25001';

// Section 4.2: 169 Hand-Crafted MAS + 120 Automatic MAS = 289 total execution traces
const N_HC = 169;
const N_AUTO = 120;

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^O3-mini$/i.test(s)) return 'o3-mini';
  if (/^GPT-oss-120B$/i.test(s)) return 'gpt-oss-120b';
  return s;
}

const board: Leaderboard = {
  benchmark: 'mp-bench-failure-attribution',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Multi-perspective failure attribution and reasoning results across Hand-Crafted and Automatic MAS logs (Table 2) in MP-Bench (arXiv:2603.25001, CC BY 4.0).',
  headline: 'Trace-weighted mean nDCG@5 (exponential gain, %) across all 289 multi-agent failure logs (169 Hand-Crafted and 120 Automatic MAS executions).',
  parts: {
    handCraftedNdcg5Exp: { name: 'Hand-Crafted nDCG@5 (Exp)', unit: '%', better: 'higher', note: 'nDCG@5 with exponential gain scaled to % on 169 Hand-Crafted MAS traces (Table 2).' },
    automaticNdcg5Exp: { name: 'Automatic nDCG@5 (Exp)', unit: '%', better: 'higher', note: 'nDCG@5 with exponential gain scaled to % on 120 Automatic MAS traces (Table 2).' },
    handCraftedNdcg5Lin: { name: 'Hand-Crafted nDCG@5 (Linear)', unit: '%', better: 'higher', note: 'nDCG@5 with linear gain scaled to % on Hand-Crafted MAS traces (Table 2).' },
    automaticNdcg5Lin: { name: 'Automatic nDCG@5 (Linear)', unit: '%', better: 'higher', note: 'nDCG@5 with linear gain scaled to % on Automatic MAS traces (Table 2).' },
    handCraftedNdcgFullExp: { name: 'Hand-Crafted nDCG@full (Exp)', unit: '%', better: 'higher', note: 'nDCG@full with exponential gain scaled to % on Hand-Crafted MAS traces (Table 2).' },
    automaticNdcgFullExp: { name: 'Automatic nDCG@full (Exp)', unit: '%', better: 'higher', note: 'nDCG@full with exponential gain scaled to % on Automatic MAS traces (Table 2).' },
  },
  stats: {
    handCraftedJudge: { name: 'Hand-Crafted Reasoning Judge', unit: 'score', better: 'higher', note: 'LLM-judge attribution reasoning score (1 to 10 scale) on Hand-Crafted MAS (Table 2).' },
    automaticJudge: { name: 'Automatic Reasoning Judge', unit: 'score', better: 'higher', note: 'LLM-judge attribution reasoning score (1 to 10 scale) on Automatic MAS (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\.?\s*Failure attribution and attribution reasoning performance/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      if (r.length < 11) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^(Model|Random)$/i.test(raw)) continue;
      const hcExp5 = num(r[1]), hcLin5 = num(r[2]), hcExpF = num(r[3]), hcJ = num(r[5]);
      const auExp5 = num(r[6]), auLin5 = num(r[7]), auExpF = num(r[8]), auJ = num(r[10]);
      if (hcExp5 == null || auExp5 == null) continue;
      const overall = Math.round((((N_HC * hcExp5 + N_AUTO * auExp5) / (N_HC + N_AUTO)) * 100) * 100) / 100;
      const metrics: Record<string, number> = {
        handCraftedNdcg5Exp: Math.round(hcExp5 * 10000) / 100,
        automaticNdcg5Exp: Math.round(auExp5 * 10000) / 100,
      };
      if (hcLin5 != null) metrics.handCraftedNdcg5Lin = Math.round(hcLin5 * 10000) / 100;
      if (auLin5 != null) metrics.automaticNdcg5Lin = Math.round(auLin5 * 10000) / 100;
      if (hcExpF != null) metrics.handCraftedNdcgFullExp = Math.round(hcExpF * 10000) / 100;
      if (auExpF != null) metrics.automaticNdcgFullExp = Math.round(auExpF * 10000) / 100;
      if (hcJ != null) metrics.handCraftedJudge = hcJ;
      if (auJ != null) metrics.automaticJudge = auJ;
      entries.push({ model: normModel(raw), score: overall, metrics });
    }
    return entries;
  },
};

export default board;
