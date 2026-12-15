import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.28651';

function normModel(raw: string): { model: string; setting?: string } {
  const s = cleanText(raw);
  if (s === 'Gemini 2.5 Pro') return { model: 'Gemini 2.5 Pro (snapshot unspecified)' };
  if (s === 'DeepSeek-R1') return { model: 'DeepSeek-R1 (snapshot unspecified)' };
  if (s === 'Doubao-Seed-1.6-thinking') return { model: 'Doubao-Seed-1.6', setting: 'thinking' };
  if (s === 'Qwen3 A22B (Thinking)') return { model: 'Qwen3-235B-A22B-Thinking (snapshot unspecified)' };
  if (s === 'Qwen3 A22B (Instruct)') return { model: 'Qwen3-235B-A22B-Instruct (snapshot unspecified)' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'scholscan',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation scores across nine academic consistency error categories under OCR-text and direct MLLM image inputs (Table 1) in ScholScan (arXiv:2603.28651, CC BY 4.0).',
  headline: 'Overall consistency error detection score (0 to 100 scale) across 1,800 annotated questions under the primary OCR-text input setting (all 16 models), with direct MLLM image-input scores in stats.',
  parts: {
    rqd: { name: 'Research Question & Definitions', unit: '%', better: 'higher', note: 'RQD category score scaled by 100 (Table 1, OCR-text).' },
    di: { name: 'Design & Identifiability', unit: '%', better: 'higher', note: 'DI category score scaled by 100 (Table 1, OCR-text).' },
    sg: { name: 'Sampling & Generalizability', unit: '%', better: 'higher', note: 'SG category score scaled by 100 (Table 1, OCR-text).' },
    mo: { name: 'Measurement & Operationalization', unit: '%', better: 'higher', note: 'MO category score scaled by 100 (Table 1, OCR-text).' },
    dhp: { name: 'Data Handling & Preprocessing', unit: '%', better: 'higher', note: 'DHP category score scaled by 100 (Table 1, OCR-text).' },
    cf: { name: 'Computation & Formulae', unit: '%', better: 'higher', note: 'CF category score scaled by 100 (Table 1, OCR-text).' },
    ic: { name: 'Inference & Conclusions', unit: '%', better: 'higher', note: 'IC category score scaled by 100 (Table 1, OCR-text).' },
    rca: { name: 'Referential & Citation Alignment', unit: '%', better: 'higher', note: 'RCA category score scaled by 100 (Table 1, OCR-text).' },
    le: { name: 'Language & Expression', unit: '%', better: 'higher', note: 'LE category score scaled by 100 (Table 1, OCR-text).' },
  },
  stats: {
    imageInput: { name: 'MLLM Image Input Score', unit: '%', better: 'higher', note: 'Overall consistency error detection score when feeding direct paper page images to MLLMs (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = findTable(html, /Table\s+1\s*:.*Model performance across 9 error categories/i);
    const keys = ['rqd', 'di', 'sg', 'mo', 'dhp', 'cf', 'ic', 'rca', 'le'];

    const imgScores = new Map<string, number>();
    const entries: LeaderboardRow[] = [];
    let mode: 'image' | 'text' = 'image';

    let open: boolean | undefined;
    for (const r of t1.rows) {
      const groupLabel = cleanText(r[0] || '');
      if (groupLabel === 'Open-Source LLMs') { open = true; continue; }
      if (groupLabel === 'Proprietary MLLMs') { open = false; continue; }
      if (groupLabel === 'Proprietary LLMs') { open = false; continue; }
      const c0 = cleanText(r[0] || '');
      if (/^MLLM\s*\(Image Input\)/i.test(c0)) { mode = 'image'; continue; }
      if (/^OCR\s*\+\s*LLM/i.test(c0)) { mode = 'text'; continue; }
      if (r.length < 11 || !c0 || /^Models?$/i.test(c0) || /^(Proprietary|Open-Source)/i.test(c0)) continue;
      const avg = num(r[1]);
      if (avg == null) continue;
      const nm = normModel(c0);
      const key = `${nm.model}::${nm.setting ?? ''}`;
      if (mode === 'image') {
        imgScores.set(key, avg);
        continue;
      }
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = num(r[i + 2]);
        if (v != null) metrics[keys[i]] = v;
      }
      const img = imgScores.get(key);
      if (img != null) metrics.imageInput = img;
      entries.push({
        model: nm.model,
        ...(open !== undefined ? { open } : {}),
        ...(nm.setting ? { setting: nm.setting } : {}),
        score: avg,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
