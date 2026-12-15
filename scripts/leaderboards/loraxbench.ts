import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.881.pdf';

// Table 6 (p. 15) gives the exact Hugging Face checkpoints for the open models.
const MODEL_MAP: Record<string, string> = {
  'Aya-8B': 'Aya-23-8B',
  'Aya-Expanse': 'Aya-Expanse-8B',
  'Bloom-1B1': 'BLOOMZ-1B1',
  'Bloom-7B1': 'BLOOMZ-7B1',
  'Cendol-7B': 'Cendol-LLaMA2-7B-Inst',
  'Gemini-1.5-Flash': guardSnapshot('Gemini-1.5-Flash'),
  'Gemini-1.5-Pro': guardSnapshot('Gemini-1.5-Pro'),
  'Gemini-2.5-Flash': guardSnapshot('Gemini-2.5-Flash'),
  'Gemma2-2B': 'Gemma-2-2B-IT',
  'Gemma2-9B': 'Gemma-2-9B-IT',
  'Gemma3-4B': 'Gemma-3-4B-IT',
  'Gemma3-12B': 'Gemma-3-12B-IT',
  'Qwen-0.5B': 'Qwen2.5-0.5B-Instruct',
  'Qwen-1.5B': 'Qwen2.5-1.5B-Instruct',
  'Qwen-7B': 'Qwen2.5-7B-Instruct',
  'Sahabat-AI': 'Gemma2-9B-CPT-Sahabat-AI-v1-Instruct',
  'Sailor-1B': 'Sailor2-1B-Chat',
  'Sailor-8B': 'Sailor2-8B-Chat',
  'SeaLLMs-7B': 'SeaLLMs-v3-7B-Chat',
  'SeaLion-v3': 'Gemma2-9B-CPT-SEA-LIONv3-Instruct',
};

function parseRegisterTable(text: string, captionRe: RegExp): Map<string, number> {
  const page = text.split('\f').find((p) => captionRe.test(p));
  if (!page) throw new Error(`loraxbench: table not found (${captionRe})`);
  const capIdx = page.search(captionRe);
  // Some pages have two tables (e.g. Table 9 and Table 10 on p. 20, Table 11 and Table 12 on p. 21).
  const before = page.slice(0, capIdx);
  const start = before.lastIndexOf('Model');
  const block = before.slice(Math.max(0, start));
  const parsed = parsePdfRows(block, { minNums: 6, maxNums: 6 });
  const map = new Map<string, number>();
  for (const r of parsed) {
    const avg = round(r.nums.reduce((a, b) => a + b, 0) / 6, 2);
    map.set(r.label, avg);
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'loraxbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.881/',
  feed: FEED,
  terms: 'Appendix Tables 8 to 13 from the LORAXBENCH EMNLP 2025 paper (2025.emnlp-main.881, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean across all six LORAXBENCH tasks over the three formal and informal register languages (Javanese, Madurese, and Sundanese) from Appendix Tables 8 to 13, as the 20-language Figure 2 plots are graphical only.',
  aliases: {
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
  },
  parts: {
    causal: { name: 'Causal Reasoning', group: 'Task' },
    nli: { name: 'Natural Language Inference', group: 'Task' },
    tydiqa: { name: 'Reading Comprehension (TyDiQA)', group: 'Task' },
    openQa: { name: 'Open QA', group: 'Task' },
    translation: { name: 'Machine Translation (ChrF++)', group: 'Task' },
    culturalQa: { name: 'Cultural QA', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const causal = parseRegisterTable(text, /Table 8:\s*Model Performance on Causal Reasoning/i);
    const nli = parseRegisterTable(text, /Table 9:\s*Model Performance on NLI/i);
    const tydiqa = parseRegisterTable(text, /Table 10:\s*Model Performance on TydiQA/i);
    const openQa = parseRegisterTable(text, /Table 11:\s*Model Performance on Open QA/i);
    const translation = parseRegisterTable(text, /Table 12:\s*Model Performance on Machine Translation/i);
    const culturalQa = parseRegisterTable(text, /Table 13:\s*Model Performance on Cultural QA/i);

    const rows: LeaderboardRow[] = [];
    for (const [raw, c] of causal.entries()) {
      // Gemini-M is omitted from Tables 12 and 13 (missing 2 of 6 tasks).
      if (raw === 'Gemini-M') continue;
      const n = nli.get(raw);
      const t = tydiqa.get(raw);
      const o = openQa.get(raw);
      const mt = translation.get(raw);
      const cq = culturalQa.get(raw);
      if (n === undefined || t === undefined || o === undefined || mt === undefined || cq === undefined) {
        throw new Error(`loraxbench: missing task scores for ${raw}`);
      }
      const score = round((c + n + t + o + mt + cq) / 6, 2);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score,
        metrics: { causal: c, nli: n, tydiqa: t, openQa: o, translation: mt, culturalQa: cq },
      });
    }
    if (rows.length !== 20) throw new Error(`loraxbench: expected 20 models across Tables 8-13, got ${rows.length}`);
    return rows;
  },
};

export default board;
