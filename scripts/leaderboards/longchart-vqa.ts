import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.01328';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3.1-flash-lite': 'gemini-3.1-flash-lite-preview',
  'Mimo-v2.5': 'MiMo-V2.5',
  'doubao-seed-2.0-lite': 'Doubao-Seed-2.0-Lite',
  'Doubao-seed-2.0-pro': 'Doubao-Seed-2.0-Pro',
};

const leaderboard: Leaderboard = {
  benchmark: 'longchart-vqa',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Extended Context total multi-chart VQA accuracy (%) across Extract, Compare, and Compute questions (Table 2)',
  terms: `Scores parsed from Tables 2, 7 and 10 of the LongChart VQA paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    extract: { name: 'Extract', note: 'Extended Context data extraction accuracy (%)' },
    compare: { name: 'Compare', note: 'Extended Context cross-chart comparison accuracy (%)' },
    compute: { name: 'Compute', note: 'Extended Context complex computation accuracy (%)' },
  },
  stats: {
    maxTokens: { name: 'Maximum tokens', unit: 'tokens', note: 'Token limit in Table 10, excluding the unscored model.' },
    extendedDataNoiseDelta: { name: 'Extended Context accuracy change (Data Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    extendedTextNoiseDelta: { name: 'Extended Context accuracy change (Text Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    extendedVisualNoiseDelta: { name: 'Extended Context accuracy change (Visual Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    extendedBlurringDelta: { name: 'Extended Context accuracy change (Blurring)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    extendedCompressionDelta: { name: 'Extended Context accuracy change (Compression)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    extendedTransformationDelta: { name: 'Extended Context accuracy change (Transformation)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthDataNoiseDelta: { name: 'In-Depth accuracy change (Data Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthTextNoiseDelta: { name: 'In-Depth accuracy change (Text Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthVisualNoiseDelta: { name: 'In-Depth accuracy change (Visual Noise)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthBlurringDelta: { name: 'In-Depth accuracy change (Blurring)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthCompressionDelta: { name: 'In-Depth accuracy change (Compression)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthTransformationDelta: { name: 'In-Depth accuracy change (Transformation)', unit: '%', note: 'Signed change under visual perturbation (Table 7).' },
    inDepthTotal: { name: 'In-Depth Total', note: 'In-Depth evaluation total accuracy (%)', unit: '%', better: 'higher' },
    inDepthExtract: { name: 'In-Depth Extract', note: 'In-Depth extraction accuracy (%)', unit: '%', better: 'higher' },
    inDepthCompare: { name: 'In-Depth Compare', note: 'In-Depth comparison accuracy (%)', unit: '%', better: 'higher' },
    inDepthCompute: { name: 'In-Depth Compute', note: 'In-Depth computation accuracy (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Extended Context/i.test(r.join(' '))));
    if (!t) throw new Error('longchart-vqa: Table 2 not found');

    const config = tables.find((x) => /^Table 10:/.test(x.caption) && x.rows[0]?.[2] === 'Max Tokens');
    const perturb = tables.find((x) => /^Table 7: Accuracy change under visual perturbations/.test(x.caption)
      && x.rows[0]?.join('|') === 'Model|Data Noise|Text Noise|Visual Noise|Blurring|Compression|Trans');
    const changes = ['DataNoise', 'TextNoise', 'VisualNoise', 'Blurring', 'Compression', 'Transformation'];
    let open: boolean | undefined;
    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r[0] === 'Proprietary MLLMs') open = false;
      if (r[0] === 'Open-source MLLMs') open = true;
      if (r.length < 9) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|baselines|human|proprietary|open-source)/i.test(raw)) continue;
      const extTot = firstNum(r[4] ?? '');
      if (extTot === undefined) continue;

      const metrics: Record<string, number> = {};
      // Table 10 uses the same names in lowercase. Table 7 uses the existing Gemini preview alias.
      const cap = config?.rows.find((v) => v[0] === raw.toLowerCase())?.[2];
      if (cap && /^\d+$/.test(cap)) metrics.maxTokens = Number(cap);
      const name = (MODEL_MAP[raw] ?? raw).toLowerCase();
      for (const [prefix, suffix] of [['extended', ''], ['inDepth', ' (D)']]) {
        const values = perturb?.rows.find((v) => v[0] === name + suffix);
        if (!values) continue;
        changes.forEach((key, i) => {
          const cell = values[i + 1]?.replace(/\s/g, '').match(/^([+-]?\d+(?:\.\d+)?)%$/);
          if (cell) metrics[prefix + key + 'Delta'] = Number(cell[1]);
        });
      }
      const extEx = firstNum(r[1] ?? '');
      const extCo = firstNum(r[2] ?? '');
      const extCp = firstNum(r[3] ?? '');
      const inEx = firstNum(r[5] ?? '');
      const inCo = firstNum(r[6] ?? '');
      const inCp = firstNum(r[7] ?? '');
      const inTot = firstNum(r[8] ?? '');
      if (extEx !== undefined) metrics.extract = round2(extEx);
      if (extCo !== undefined) metrics.compare = round2(extCo);
      if (extCp !== undefined) metrics.compute = round2(extCp);
      if (inTot !== undefined) metrics.inDepthTotal = round2(inTot);
      if (inEx !== undefined) metrics.inDepthExtract = round2(inEx);
      if (inCo !== undefined) metrics.inDepthCompare = round2(inCo);
      if (inCp !== undefined) metrics.inDepthCompute = round2(inCp);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(extTot),
        open,
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
