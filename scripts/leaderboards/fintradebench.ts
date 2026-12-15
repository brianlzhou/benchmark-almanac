import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.19225';

// Exact identifiers from Table 16
function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Llama-4-Scout') return 'Llama-4-Scout-17B-16E-Instruct';
  if (s === 'Ministral-3-8B') return 'Ministral-3-8B-Instruct-2512';
  return guardSnapshot(s);
}

const toPct = (v: number | undefined) => (v != null ? Math.round(v * 20 * 100) / 100 : undefined);

const board: Leaderboard = {
  benchmark: 'fintradebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Common-evidence RAG and No-RAG evaluation on human-validated Core400 (Tables 2 and 22, exact model IDs in Table 16) in FinTradeBench (arXiv:2603.19225, CC BY 4.0).',
  headline: 'Claude Sonnet 4.5 evidence-aware judge Likert score (1 to 5 scale multiplied by 20 to 0 to 100%) on the human-audited Core400 financial reasoning set under No-RAG and RAG settings.',
  stats: {
    retrievalEffectN: { name: 'Paired items across all lanes', unit: 'count' },
    retrievalEffectFundamentalN: { name: 'Fundamental paired items', unit: 'count' },
    retrievalEffectTradingN: { name: 'Trading paired items', unit: 'count' },
    retrievalEffectHybridN: { name: 'Hybrid paired items', unit: 'count' },
    retrievalEffect: { name: 'RAG minus No-RAG', unit: 'score', note: 'Mean paired difference on the original 1–5 Likert scale (Table 22).' },
    retrievalEffectFundamental: { name: 'Fundamental RAG minus No-RAG', unit: 'score', note: 'Paired difference in Likert points (Table 22).' },
    retrievalEffectTrading: { name: 'Trading RAG minus No-RAG', unit: 'score', note: 'Paired difference in Likert points (Table 22).' },
    retrievalEffectHybrid: { name: 'Hybrid RAG minus No-RAG', unit: 'score', note: 'Paired difference in Likert points (Table 22).' },
  },
  parts: {
    fundamental: { name: 'Fundamental', unit: '%', better: 'higher', note: 'Fundamental analysis lane Likert score scaled by 20 to % (Table 2).' },
    trading: { name: 'Trading', unit: '%', better: 'higher', note: 'Trading signals lane Likert score scaled by 20 to % (Table 2).' },
    hybrid: { name: 'Hybrid', unit: '%', better: 'higher', note: 'Cross-signal Fundamental plus Trading lane Likert score scaled by 20 to % (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Common-evidence RAG evaluation on Core400/i);
    const paired = findTable(html, /Table\s+22\s*:.*Effect of retrieval.*common-evidence Core400/i);
    if (paired.rows[0]?.[3] !== '95% CI') throw new Error('FinTradeBench: missing paired intervals');
    const keys = new Map([['All', 'retrievalEffect'], ['Fund.', 'retrievalEffectFundamental'],
      ['Trad.', 'retrievalEffectTrading'], ['Hybrid', 'retrievalEffectHybrid']]);
    const effects = new Map<string, Record<string, number>>();
    let current = '';
    for (const row of paired.rows.slice(1)) {
      if (row[0] && row.slice(1).every((s) => !s)) {
        current = row[0];
        continue;
      }
      const key = keys.get(row[0]);
      const ci = row[3]?.replace(/\s/g, '').match(/^\[([+-]?\d*\.\d+),([+-]?\d*\.\d+)\]$/);
      const delta = row[2]?.replace(/\s/g, '');
      if (!key || !current || !/^\d+$/.test(row[1]) || !ci || Number(ci[1]) > Number(ci[2]) || !/^[+-]?\d+\.\d+$/.test(delta)) {
        throw new Error('FinTradeBench: unexpected paired effect');
      }
      const m: Record<string, number> = effects.get(current) ?? {};
      if (key in m) throw new Error('FinTradeBench: duplicate paired effect');
      m[key] = Number(delta);
      m[key + 'Low'] = Number(ci[1]);
      m[key + 'High'] = Number(ci[2]);
      m[key + 'N'] = Number(row[1]);
      effects.set(current, m);
    }
    const entries: LeaderboardRow[] = [];

    for (const r of t2.rows) {
      if (r.length < 12) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^Model$/i.test(raw)) continue;
      const model = normModel(raw);

      const fNr = toPct(num(r[1])), fR = toPct(num(r[2]));
      const tNr = toPct(num(r[4])), tR = toPct(num(r[5]));
      const hNr = toPct(num(r[7])), hR = toPct(num(r[8]));
      const oNr = toPct(num(r[10])), oR = toPct(num(r[11]));

      if (oNr != null) {
        const m: Record<string, number> = {};
        if (fNr != null) m.fundamental = fNr;
        if (tNr != null) m.trading = tNr;
        if (hNr != null) m.hybrid = hNr;
        entries.push({ model, setting: 'no-rag', score: oNr, metrics: m });
      }
      if (oR != null) {
        // Attach each contrast once, to its RAG row. Keep the paper's signed, unscaled values.
        const m: Record<string, number> = { ...effects.get(raw) };
        if (fR != null) m.fundamental = fR;
        if (tR != null) m.trading = tR;
        if (hR != null) m.hybrid = hR;
        entries.push({ model, setting: 'rag', score: oR, metrics: m });
      }
    }
    return entries;
  },
};

export default board;
