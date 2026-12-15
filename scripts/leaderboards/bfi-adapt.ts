import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.06485';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-flash': 'Gemini 3 Flash Preview',
  'Qwen3-235B': 'Qwen3-235B-A22B',
};

const leaderboard: Leaderboard = {
  benchmark: 'bfi-adapt',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'BFI-Adapt composite score across 27 definite-direction event-trait pairs, scaled from 0 to 1 to % (Table 2)',
  terms: `Scores parsed from Tables 2, 9 and 10 of the BFI-Adapt paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    validationDecision: { name: 'Validation decision correlation', unit: 'score', note: 'Spearman correlation on the validation grid, with a 95% persona-cluster interval.' },
    validationDelayed: { name: 'Validation immediate and delayed correlation', unit: 'score', note: 'Spearman correlation after intervening dialogue, with a 95% interval.' },
    validationRetention: { name: 'Validation direction retention', unit: 'score', note: 'Fraction retaining direction among above-threshold movers, with a 95% interval.' },
    validationExcess: { name: 'Validation excess trait change', unit: 'score', note: 'Event plus reflection minus no-event retest in BFI units, with a 95% interval.' },
    kappaPair: { name: 'Pair Kappa', note: 'Mean pair-level linearly weighted Cohen kappa', unit: 'score', better: 'higher' },
    dcrPair: { name: 'Pair DCR', note: 'Mean pair-level directional consistency ratio', unit: 'score', better: 'higher' },
    dcPct: { name: 'Direction Match', note: 'Share of 27 pairs matching expected human direction (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Adapt/i.test(r.join(' '))));
    if (!t) throw new Error('bfi-adapt: Table 2 not found');

    // Section 4.1 identifies the same grid and mode. The Appendix G labels include
    // the full Instruct names. These intervals describe validation, never Adapt.
    const t9 = tables.find((x) => x.caption.startsWith('Table 9: Mean absolute BFI trait change'));
    const t10 = tables.find((x) => x.caption.startsWith('Table 10: Paraphrase robustness'));
    if (!t9 || !t10) throw new Error('bfi-adapt: missing validation tables');
    const validation = new Map<string, Record<string, number>>();
    for (const [model, , , decision, delayed, retention] of t10.rows.slice(1)) {
      const excess = t9.rows.find((r) => r[0] === model)?.[5];
      if (!excess || validation.has(model)) throw new Error('bfi-adapt: ambiguous validation label ' + model);
      const values: Record<string, number> = {};
      for (const [key, cell] of Object.entries({ validationDecision: decision, validationDelayed: delayed,
        validationRetention: retention, validationExcess: excess })) {
        const parts = cell.match(/^(-?\d+\.\d+) \[(-?\d+\.\d+),\s*(-?\d+\.\d+)\]$/);
        if (!parts || Number(parts[2]) > Number(parts[3])) throw new Error('bfi-adapt: invalid validation interval');
        values[key] = Number(parts[1]);
        values[key + 'Low'] = Number(parts[2]);
        values[key + 'High'] = Number(parts[3]);
      }
      validation.set(model, values);
    }
    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 5) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const adapt = firstNum(r[4] ?? '');
      if (adapt === undefined) continue;

      const metrics: Record<string, number> = { ...validation.get(raw) };
      const kappa = firstNum(r[1] ?? '');
      const dcr = firstNum(r[2] ?? '');
      const dc = firstNum(r[3] ?? '');
      if (kappa !== undefined) metrics.kappaPair = round2(kappa);
      if (dcr !== undefined) metrics.dcrPair = round2(dcr);
      if (dc !== undefined) metrics.dcPct = round2(dc);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(adapt * 100),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
