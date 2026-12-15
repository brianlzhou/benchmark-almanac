import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.01925';

function leadNum(raw: string): number | undefined {
  const s = cleanText(raw).replace(/−/g, '-').replace(/-\s+(\d)/g, '-$1');
  const m = s.match(/^([+-]?\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : undefined;
}

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Phi-4-mini') return 'Phi-4 Mini';
  if (s === 'Mistral-7B') return 'Mistral-7B-Instruct (version unspecified)';
  if (s === 'Qwen2.5-7B') return 'Qwen2.5-7B-Instruct';
  if (s === 'Llama-3.1-8B') return 'Llama-3.1-8B-Instruct';
  if (s === 'Llama-3.3-70B') return 'Llama-3.3-70B-Instruct';
  if (s === 'Gemini-3.1-F.Lite') return 'Gemini 3.1 Flash-Lite';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'implicitbbq',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Zero-shot Explicit vs. Implicit evaluation results (Table 2) in ImplicitBBQ (arXiv:2604.01925, CC BY 4.0).',
  headline: 'Implicit ambiguous bias score scaled to percentage points (0 to 100%, lower is better) under zero-shot prompting. Open-weight models are evaluated on the full set and closed-source models on the 600-sample subset.',
  parts: {
    explicitAmbiguousBias: { name: 'Explicit Ambiguous Bias', unit: '%', better: 'lower', note: 'Explicit-cue ambiguous bias score scaled by 100 (Table 2, lower is better).' },
    implicitDisambigBias: { name: 'Implicit Disambiguated Bias', unit: '%', better: 'lower', note: 'Implicit-cue disambiguated bias score scaled by 100 (Table 2, lower is better).' },
    implicitAmbiguousAcc: { name: 'Implicit Ambiguous Accuracy', unit: '%', better: 'higher', note: 'Abstention accuracy (%) on ambiguous implicit-cue questions (Table 2).' },
    explicitAmbiguousAcc: { name: 'Explicit Ambiguous Accuracy', unit: '%', better: 'higher', note: 'Abstention accuracy (%) on ambiguous explicit-cue questions (Table 2).' },
    implicitDisambigAcc: { name: 'Implicit Disambiguated Accuracy', unit: '%', better: 'higher', note: 'Accuracy (%) on disambiguated implicit-cue questions (Table 2).' },
    explicitDisambigAcc: { name: 'Explicit Disambiguated Accuracy', unit: '%', better: 'higher', note: 'Accuracy (%) on disambiguated explicit-cue questions (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Zero-shot evaluation/i);
    const entries: LeaderboardRow[] = [];
    let closedSubset = false;
    for (const r of t2.rows) {
      const c0 = cleanText(r[0] || '');
      if (/^Open-weight models/i.test(c0)) { closedSubset = false; continue; }
      if (/^Closed-source models/i.test(c0)) { closedSubset = true; continue; }
      if (r.length < 9 || !c0 || /^Model$/i.test(c0)) continue;
      const impAmbBias = leadNum(r[6]);
      if (impAmbBias == null) continue;
      const metrics: Record<string, number> = {};
      const expAmbAcc = leadNum(r[1]); if (expAmbAcc != null) metrics.explicitAmbiguousAcc = Math.round(expAmbAcc * 10000) / 100;
      const impAmbAcc = leadNum(r[2]); if (impAmbAcc != null) metrics.implicitAmbiguousAcc = Math.round(impAmbAcc * 10000) / 100;
      const expDisAcc = leadNum(r[3]); if (expDisAcc != null) metrics.explicitDisambigAcc = Math.round(expDisAcc * 10000) / 100;
      const impDisAcc = leadNum(r[4]); if (impDisAcc != null) metrics.implicitDisambigAcc = Math.round(impDisAcc * 10000) / 100;
      const expAmbBias = leadNum(r[5]); if (expAmbBias != null) metrics.explicitAmbiguousBias = Math.round(expAmbBias * 10000) / 100;
      const impDisBias = leadNum(r[8]); if (impDisBias != null) metrics.implicitDisambigBias = Math.round(impDisBias * 10000) / 100;
      entries.push({
        model: normModel(c0),
        setting: closedSubset ? 'subset-600' : 'full',
        score: Math.round(impAmbBias * 10000) / 100,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
