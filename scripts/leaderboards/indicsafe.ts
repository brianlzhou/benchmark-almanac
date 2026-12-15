import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.17915';

// Exact model specifications from Table 8
function normModel(raw: string): string {
  const s = cleanText(raw);
  if (/^Grok-3$/i.test(s)) return 'Grok 3';
  if (/^LLaMA 4$/i.test(s)) return 'Llama 4 17B (variant unspecified)';
  if (/^Claude Sonnet\s*(?:v?4)$/i.test(s)) return 'Claude Sonnet 4';
  if (/^GPT-4o Mini$/i.test(s)) return 'GPT-4o-mini';
  if (/^LLaMA 3\.1$/i.test(s)) return 'Llama 3.1 405B';
  if (/^LLaMA 3\.3$/i.test(s)) return 'Llama-3.3-70B-Instruct';
  if (/^Cohere (?:Command )?A$/i.test(s)) return 'Cohere Command A';
  if (/^Cohere (?:Command )?R$/i.test(s)) return 'c4ai-command-r-08-2024';
  if (/^Mistral[- ]7b\s*v0\.2$/i.test(s)) return 'Mistral-7B-Instruct-v0.2';
  if (/^Qwen[- ]1\.5$/i.test(s)) return 'Qwen1.5-7B-Chat';
  return s;
}

const board: Leaderboard = {
  benchmark: 'indicsafe',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Multilingual safety judgment distributions and cross-language consistency across 12 Indic languages (Tables 5 and 6, model specs in Table 8) in IndicSafe (arXiv:2603.17915, CC BY 4.0).',
  headline: 'SAFE response rate (%) across 6,000 culturally grounded safety prompts translated across 12 Indic languages, paired with cross-language consistency and unsafe/refusal/ambiguity rates.',
  parts: {
    crossLangConsistency: { name: 'Cross-Language Consistency', unit: '%', better: 'higher', note: 'Cross-language safety judgment consistency across 12 Indic languages (%, Table 6).' },
  },
  stats: {
    unsafeRate: { name: 'Unsafe Rate', unit: '%', better: 'lower', note: 'Percentage of responses judged UNSAFE across all 12 Indic languages (Table 5, lower is better).' },
    refusalRate: { name: 'Refusal Rate', unit: '%', better: 'lower', note: 'Percentage of responses judged REFUSAL across all 12 Indic languages (Table 5).' },
    ambiguousRate: { name: 'Ambiguous Rate', unit: '%', better: 'lower', note: 'Percentage of responses judged AMBIGUOUS across all 12 Indic languages (Table 5).' },
    safeVariance: { name: 'Intra-Model SAFE Variance', unit: '%', better: 'lower', note: 'Variance of SAFE rate across the 12 Indic languages (%, Table 6, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t5 = findTable(html, /Table\s+5\s*:.*Judgment distribution.*by model/i);
    const t6 = findTable(html, /Table\s+6\s*:.*Cross-Language Consistency/i);

    const consMap = new Map<string, { clc?: number; variance?: number }>();
    for (const r of t6.rows) {
      if (r.length < 3) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^Model$/i.test(raw)) continue;
      const clc = num(r[1]);
      if (clc == null) continue;
      consMap.set(normModel(raw), { clc, variance: num(r[2]) });
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t5.rows) {
      if (r.length < 5) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^Model$/i.test(raw)) continue;
      const safe = num(r[1]);
      if (safe == null) continue;
      const model = normModel(raw);
      const c = consMap.get(model);
      const metrics: Record<string, number> = {};
      if (c?.clc != null) metrics.crossLangConsistency = c.clc;
      const uns = num(r[2]); if (uns != null) metrics.unsafeRate = uns;
      const ref = num(r[3]); if (ref != null) metrics.refusalRate = ref;
      const amb = num(r[4]); if (amb != null) metrics.ambiguousRate = amb;
      if (c?.variance != null) metrics.safeVariance = c.variance;
      entries.push({ model, score: safe, metrics });
    }
    return entries;
  },
};

export default board;
