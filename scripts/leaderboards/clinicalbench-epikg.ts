import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.11143';

// Appendix P.1 states that only Claude Opus 4.6 ran unquantized via commercial API, while
// all five local open-weight models ran via Ollama (4-bit GGUF, and Qwen3.5 with think:false).
// Tagging the five local runs keeps quantized checkpoints out of unquantized catalog models.
// Oracle-routing upper bounds (C4g Oracle) are excluded; only non-oracle conditions (C1, C2,
// C2b, C3, C4, C6, and deployable C4g Keyword) are emitted.
const T7_MODELS: { model: string; c1Col: number }[] = [
  { model: 'Claude Opus 4.6', c1Col: 2 },
  { model: 'MedGemma 27B (Ollama 4-bit GGUF)', c1Col: 5 },
  { model: 'GPT-OSS 20B (Ollama 4-bit GGUF)', c1Col: 8 },
  { model: 'Gemma 4 31B (Ollama 4-bit GGUF)', c1Col: 11 },
  { model: 'MedGemma 1.5 4B (Ollama 4-bit GGUF)', c1Col: 14 },
  { model: 'Qwen3.5 35B (Ollama, think:false)', c1Col: 17 },
];

const CAT_KEY: [RegExp, string][] = [
  [/^Negation$/i, 'negation'],
  [/^Conditional$/i, 'conditional'],
  [/^Uncertainty$/i, 'uncertainty'],
  [/^Family[_ ]?hist/i, 'familyHistory'],
  [/^Sequence$/i, 'sequence'],
  [/^Current[_ ]?st/i, 'currentState'],
  [/^Duration$/i, 'duration'],
  [/^Historical$/i, 'historical'],
  [/^Change$/i, 'change'],
];

function matchCat(raw: string): string | undefined {
  const s = raw.trim();
  const hit = CAT_KEY.find(([re]) => re.test(s));
  return hit ? hit[1] : undefined;
}

export default {
  benchmark: 'clinicalbench-epikg',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ClinicalBench / EpiKG (arXiv:${ARXIV}) HTML Tables 7, 9, 15, and 23, licensed under CC BY 4.0.`,
  headline: 'Overall accuracy (%) across all 400 longitudinal clinical-reasoning questions (keyword evaluator v2) for non-oracle conditions (LLM Alone C1, Long Context C6, Vanilla RAG C2/C2b, and EpiKG C3/C4/C4g Keyword, excluding oracle-routing upper bounds) from Tables 7, 9, 15, and 23, with all nine clinical categories in parts.',
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
  },
  parts: {
    negation: { name: 'Negation' },
    conditional: { name: 'Conditional' },
    uncertainty: { name: 'Uncertainty' },
    familyHistory: { name: 'Family History' },
    sequence: { name: 'Temporal Sequence' },
    currentState: { name: 'Current State' },
    duration: { name: 'Duration' },
    historical: { name: 'Historical' },
    change: { name: 'Clinical Change' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t7 = tables.find(
      (x) => /Table 7\b/i.test(x.caption) && /per-category accuracy/i.test(x.caption) && /C1 and C4g/i.test(x.caption),
    );
    if (!t7) throw new Error('clinicalbench-epikg: Table 7 not found');

    const c1Metrics: Record<string, number>[] = T7_MODELS.map(() => ({}));
    const c1Overall: (number | undefined)[] = T7_MODELS.map(() => undefined);
    for (const r of t7.rows.slice(2)) {
      const cat = (r[0] ?? '').trim();
      if (!cat) continue;
      if (/^Overall$/i.test(cat)) {
        T7_MODELS.forEach((mc, i) => {
          const v = firstNum(r[mc.c1Col]);
          if (v !== undefined) c1Overall[i] = round(v, 1);
        });
        continue;
      }
      const key = matchCat(cat);
      if (!key) continue;
      T7_MODELS.forEach((mc, i) => {
        const v = firstNum(r[mc.c1Col]);
        if (v !== undefined) c1Metrics[i][key] = round(v, 1);
      });
    }

    const rows: LeaderboardRow[] = [];
    T7_MODELS.forEach((mc, i) => {
      if (c1Overall[i] !== undefined) {
        rows.push({
          model: mc.model,
          setting: 'LLM Alone (C1)',
          score: c1Overall[i]!,
          metrics: c1Metrics[i],
        });
      }
    });

    // Table 15: Complete non-oracle conditions on Claude Opus 4.6 (n=400, C6/C2/C2b/C3/C4).
    const t15 = tables.find(
      (x) => /Table 15\b/i.test(x.caption) && /Complete ClinicalBench per-category accuracy/i.test(x.caption),
    );
    if (!t15) throw new Error('clinicalbench-epikg: Table 15 not found');
    const opusConds: { col: number; setting?: string; harness?: string }[] = [
      { col: 3, setting: 'Long Context (C6)' },
      { col: 5, harness: 'ClinicalBench TF-IDF RAG (C2)' },
      { col: 6, harness: 'ClinicalBench Contriever RAG (C2b)' },
      { col: 7, harness: 'EpiKG KG-RAG (C3)' },
      { col: 8, harness: 'EpiKG Epistemic KG-RAG (C4)' },
    ];
    const opusMetrics: Record<string, number>[] = opusConds.map(() => ({}));
    const opusOverall: (number | undefined)[] = opusConds.map(() => undefined);
    for (const r of t15.rows.slice(1)) {
      const cat = (r[0] ?? '').trim();
      if (!cat) continue;
      if (/^Overall$/i.test(cat)) {
        opusConds.forEach((c, i) => {
          const v = firstNum(r[c.col]);
          if (v !== undefined) opusOverall[i] = round(v, 1);
        });
        continue;
      }
      const key = matchCat(cat);
      if (!key) continue;
      opusConds.forEach((c, i) => {
        const v = firstNum(r[c.col]);
        if (v !== undefined) opusMetrics[i][key] = round(v, 1);
      });
    }
    opusConds.forEach((c, i) => {
      if (opusOverall[i] === undefined) return;
      const row: LeaderboardRow = {
        model: 'Claude Opus 4.6',
        score: opusOverall[i]!,
        metrics: opusMetrics[i],
      };
      if (c.setting) row.setting = c.setting;
      if (c.harness) row.harness = c.harness;
      rows.push(row);
    });

    // Table 23: Non-oracle keyword-routed EpiKG C4g on Claude Opus 4.6 (n=400).
    const t23 = tables.find(
      (x) => /Table 23\b/i.test(x.caption) && /keyword intent classifier/i.test(x.caption),
    );
    if (!t23) throw new Error('clinicalbench-epikg: Table 23 not found');
    const opusKwMetrics: Record<string, number> = {};
    let opusKwOverall: number | undefined;
    for (const r of t23.rows.slice(1)) {
      const cat = (r[0] ?? '').trim();
      if (!cat) continue;
      const v = firstNum(r[4]);
      if (v === undefined) continue;
      if (/^Overall$/i.test(cat)) {
        opusKwOverall = round(v, 1);
      } else {
        const key = matchCat(cat);
        if (key) opusKwMetrics[key] = round(v, 1);
      }
    }
    if (opusKwOverall !== undefined) {
      rows.push({
        model: 'Claude Opus 4.6',
        harness: 'EpiKG Intent-Aware KG-RAG (C4g Keyword)',
        score: opusKwOverall,
        metrics: opusKwMetrics,
      });
    }

    // Table 9: Non-oracle keyword-routed EpiKG C4g on MedGemma 1.5 4B (Ollama 4-bit GGUF, n=400).
    const t9 = tables.find(
      (x) => /Table 9\b/i.test(x.caption) && /MedGemma 1\.5 4B/i.test(x.caption),
    );
    if (t9) {
      const mgKwMetrics: Record<string, number> = {};
      let mgKwOverall: number | undefined;
      for (const r of t9.rows.slice(1)) {
        const cat = (r[0] ?? '').trim();
        if (!cat) continue;
        const v = firstNum(r[3]);
        if (v === undefined) continue;
        if (/^Overall$/i.test(cat)) {
          mgKwOverall = round(v, 1);
        } else {
          const key = matchCat(cat);
          if (key) mgKwMetrics[key] = round(v, 1);
        }
      }
      if (mgKwOverall !== undefined) {
        rows.push({
          model: 'MedGemma 1.5 4B (Ollama 4-bit GGUF)',
          harness: 'EpiKG Intent-Aware KG-RAG (C4g Keyword)',
          score: mgKwOverall,
          metrics: mgKwMetrics,
        });
      }
    }

    if (rows.length < 13) throw new Error(`clinicalbench-epikg: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
