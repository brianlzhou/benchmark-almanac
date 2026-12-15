import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';

const ARXIV = '2512.01255';

const MODEL_MAP: Record<string, string> = {
  'Claude-4.5': 'Claude Sonnet 4.5',
  'Gemini-Flash': 'Gemini Flash (version unspecified)',
};

export default {
  benchmark: 'arenajs',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ARENAJS (arXiv:${ARXIV}) HTML Table I, licensed under CC BY-NC-ND 4.0.`,
  headline: 'ARENAJS equal-weighted mean project-level Full-split F1 score (%) across Original, Noise, Obfuscated, Noise+Obfuscation, and Prompt Injection variants from Table I, with per-variant and function-level F1 in parts and Original Precision, Recall, and VD-S in stats.',
  parts: {
    original: { name: 'Original (Project-Level)', group: 'Variant' },
    noise: { name: 'Noise (Project-Level)', group: 'Variant' },
    obfuscated: { name: 'Obfuscated (Project-Level)', group: 'Variant' },
    noiseObfuscated: { name: 'Noise+Obfuscation (Project-Level)', group: 'Variant' },
    promptInjection: { name: 'Prompt Injection (Project-Level)', group: 'Variant' },
    originalFunc: { name: 'Original (Function-Level)', group: 'Granularity' },
  },
  stats: {
    precision: { name: 'Original Project-Level Precision', unit: '%', better: 'higher' },
    recall: { name: 'Original Project-Level Recall', unit: '%', better: 'higher' },
    vds: { name: 'Original Project-Level VD-S', unit: '%', better: 'lower', note: 'False negative rate at FPR <= 0.5%.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = inlinePaperTables(html).find((x) => (x[0]?.[0] ?? '').trim() === 'LLM Name' && x.length >= 25);
    if (!t) throw new Error('arenajs: Table I not found');

    const byModel = new Map<string, Record<string, string[]>>();
    for (const r of t.slice(3)) {
      const m = (r[0] ?? '').trim();
      const metric = (r[1] ?? '').trim();
      if (!m || !metric) continue;
      let entry = byModel.get(m);
      if (!entry) {
        entry = {};
        byModel.set(m, entry);
      }
      entry[metric.toLowerCase()] = r;
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, mRows] of byModel) {
      const f1Row = mRows['f1-score'];
      if (!f1Row) continue;
      const orig = firstNum(f1Row[2]);
      const func = firstNum(f1Row[4]);
      const noise = firstNum(f1Row[6]);
      const obf = firstNum(f1Row[10]);
      const nobf = firstNum(f1Row[14]);
      const pinj = firstNum(f1Row[18]);
      if (orig === undefined || noise === undefined || obf === undefined || nobf === undefined || pinj === undefined) continue;
      const metrics: Record<string, number> = {
        original: round(orig, 1),
        noise: round(noise, 1),
        obfuscated: round(obf, 1),
        noiseObfuscated: round(nobf, 1),
        promptInjection: round(pinj, 1),
      };
      if (func !== undefined) metrics.originalFunc = round(func, 1);
      const prec = firstNum(mRows['precision']?.[2]);
      const rec = firstNum(mRows['recall']?.[2]);
      const vds = firstNum(mRows['vd-s']?.[2]);
      if (prec !== undefined) metrics.precision = round(prec, 1);
      if (rec !== undefined) metrics.recall = round(rec, 1);
      if (vds !== undefined) metrics.vds = round(vds, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((orig + noise + obf + nobf + pinj) / 5, 2),
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`arenajs: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
