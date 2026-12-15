import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.29902';

function normModel(raw: string): string {
  const s = cleanText(raw);
  // Section 5.1 explicitly specifies Grok-4.1 Fast Reasoning
  if (/^Grok-4\.1$/i.test(s)) return 'Grok 4.1 Fast (reasoning)';
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  if (/^LLaMA-3\.2-11B$/i.test(s)) return 'Llama 3.2 11B Vision Instruct';
  if (/^InternVL-3\.5-14B$/i.test(s)) return 'InternVL3.5-14B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'atp-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Final Score, Success Rate, Missed Image, and tool-set F1 results across eight categories (Tables 3, 4, 5, and 6) in ATP-Bench (arXiv:2603.29902, CC BY 4.0).',
  headline: 'Average Final Score (%) across eight visual-critical categories (7,702 human-verified questions) for interleaved text-and-image tool planning.',
  parts: {
    academic: { name: 'Academic', unit: '%', better: 'higher', note: 'Final Score (%) on Academic queries (Table 3).' },
    manual: { name: 'Manual', unit: '%', better: 'higher', note: 'Final Score (%) on Manual queries (Table 3).' },
    recipe: { name: 'Recipe', unit: '%', better: 'higher', note: 'Final Score (%) on Recipe queries (Table 3).' },
    fashion: { name: 'Fashion', unit: '%', better: 'higher', note: 'Final Score (%) on Fashion queries (Table 3).' },
    renovation: { name: 'Renovation', unit: '%', better: 'higher', note: 'Final Score (%) on Renovation queries (Table 3).' },
    product: { name: 'Product', unit: '%', better: 'higher', note: 'Final Score (%) on Product queries (Table 3).' },
    travel: { name: 'Travel', unit: '%', better: 'higher', note: 'Final Score (%) on Travel queries (Table 3).' },
    encyclopedia: { name: 'Encyclopedia', unit: '%', better: 'higher', note: 'Final Score (%) on Encyclopedia queries (Table 3).' },
    successRate: { name: 'Success Rate', unit: '%', better: 'higher', note: 'Average Success Rate (%) across eight categories (Table 4).' },
    toolF1: { name: 'Tool Set F1', unit: '%', better: 'higher', note: 'Tool-set F1 score (%) against ground truth (Table 6).' },
  },
  stats: {
    missedImages: { name: 'Missed Images', unit: 'count', better: 'lower', note: 'Average number of missed images per query across eight categories (Table 5, lower is better).' },
    toolPrecision: { name: 'Tool Precision', unit: '%', better: 'higher', note: 'Tool-set precision (%) against ground truth (Table 6).' },
    toolRecall: { name: 'Tool Recall', unit: '%', better: 'higher', note: 'Tool-set recall (%) against ground truth (Table 6).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Final Score of models/i);
    const t4 = findTable(html, /Table\s+4\s*:.*Success Rate of models/i);
    const t5 = findTable(html, /Table\s+5\s*:.*Missed Image of models/i);
    const t6 = findTable(html, /Table\s+6\s*:.*Tool set precision/i);

    const srMap = new Map<string, number>();
    for (const r of t4.rows) {
      if (r.length < 10) continue;
      const m = cleanText(r[0]);
      if (!m || /^MLLM$/i.test(m)) continue;
      const v = num(r[9]);
      if (v != null) srMap.set(normModel(m), v);
    }

    const miMap = new Map<string, number>();
    for (const r of t5.rows) {
      if (r.length < 10) continue;
      const m = cleanText(r[0]);
      if (!m || /^MLLM$/i.test(m)) continue;
      const v = num(r[9]);
      if (v != null) miMap.set(normModel(m), v);
    }

    const toolMap = new Map<string, { p?: number; r?: number; f1?: number }>();
    for (const r of t6.rows) {
      if (r.length < 4) continue;
      const m = cleanText(r[0]);
      if (!m || /^Model$/i.test(m)) continue;
      toolMap.set(normModel(m), { p: num(r[1]), r: num(r[2]), f1: num(r[3]) });
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      if (r.length < 10) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^MLLM$/i.test(raw)) continue;
      const avg = num(r[9]);
      if (avg == null) continue;
      const model = normModel(raw);
      const metrics: Record<string, number> = {};
      const keys = ['academic', 'manual', 'recipe', 'fashion', 'renovation', 'product', 'travel', 'encyclopedia'];
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[i + 1]);
        if (v != null) metrics[keys[i]] = v;
      }
      const sr = srMap.get(model); if (sr != null) metrics.successRate = sr;
      const mi = miMap.get(model); if (mi != null) metrics.missedImages = mi;
      const tl = toolMap.get(model);
      if (tl?.f1 != null) metrics.toolF1 = tl.f1;
      if (tl?.p != null) metrics.toolPrecision = tl.p;
      if (tl?.r != null) metrics.toolRecall = tl.r;
      entries.push({ model, score: avg, metrics });
    }
    return entries;
  },
};

export default board;
