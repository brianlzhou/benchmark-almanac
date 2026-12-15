import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.01291';

const MODEL_MAP: Record<string, string> = {
  'Llama3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  // Keep fine-tuned MARBERTv2 distinct so it never credits base MARBERTv2
  'MARBERTv2 (fine-tuned)': 'MARBERTv2-ADS-Finetuned',
};

const leaderboard: Leaderboard = {
  benchmark: 'arabicdialectsafety',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Dialect-conditioned binary safety classification Macro-F1 (%) across 25,071 Arabic prompts (Table 4)',
  terms: `Scores parsed from Table 4 and Table 6 of the ArabicDialectSafety paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    accuracy: { name: 'Accuracy', note: 'Dialect-conditioned binary classification accuracy (%)', unit: '%', better: 'higher' },
    precision: { name: 'Precision', note: 'Dialect-conditioned binary precision (%)', unit: '%', better: 'higher' },
    recall: { name: 'Recall', note: 'Dialect-conditioned binary recall (%)', unit: '%', better: 'higher' },
    noDialectF1: { name: 'No-Dialect F1', note: 'Binary classification Macro-F1 without dialect conditioning (%)', unit: '%', better: 'higher' },
    granularMacroF1: { name: 'Granular F1', note: 'Seven-category harm classification Macro-F1 with dialect conditioning (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tBin = tables.find((t) => /Table\s+4\b/i.test(t.caption) && t.rows.some((r) => /Macro F1/i.test(r.join(' '))));
    if (!tBin) throw new Error('arabicdialectsafety: Table 4 not found');

    const tGran = tables.find((t) => /Table\s+6\b/i.test(t.caption) && t.rows.some((r) => /Macro F1/i.test(r.join(' '))));
    const granYes = new Map<string, number>();
    if (tGran) {
      for (const r of tGran.rows) {
        if (r.length < 6) continue;
        if (!/^yes$/i.test((r[1] ?? '').trim())) continue;
        const m = cleanModel(r[0] ?? '');
        const f1 = firstNum(r[5] ?? '');
        if (m && f1 !== undefined) granYes.set(m.toLowerCase(), round2(f1 * 100));
      }
    }

    const noDialF1 = new Map<string, number>();
    for (const r of tBin.rows) {
      if (r.length < 6) continue;
      if (!/^no$/i.test((r[1] ?? '').trim())) continue;
      const m = cleanModel(r[0] ?? '');
      const f1 = firstNum(r[5] ?? '');
      if (m && f1 !== undefined) noDialF1.set(m.toLowerCase(), round2(f1 * 100));
    }

    const out: LeaderboardRow[] = [];
    for (const r of tBin.rows) {
      if (r.length < 6) continue;
      if (!/^yes$/i.test((r[1] ?? '').trim())) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|TF-IDF)/i.test(raw)) continue;
      const f1 = firstNum(r[5] ?? '');
      if (f1 === undefined) continue;

      const metrics: Record<string, number> = {};
      const acc = firstNum(r[2] ?? '');
      const prec = firstNum(r[3] ?? '');
      const rec = firstNum(r[4] ?? '');
      if (acc !== undefined) metrics.accuracy = round2(acc * 100);
      if (prec !== undefined) metrics.precision = round2(prec * 100);
      if (rec !== undefined) metrics.recall = round2(rec * 100);
      const nd = noDialF1.get(raw.toLowerCase());
      if (nd !== undefined) metrics.noDialectF1 = nd;
      const gr = granYes.get(raw.toLowerCase());
      if (gr !== undefined) metrics.granularMacroF1 = gr;

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(f1 * 100),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
