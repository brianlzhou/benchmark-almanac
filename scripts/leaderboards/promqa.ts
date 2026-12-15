import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.579.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.22211';

function normalizeModel(raw: string): { model: string; models?: string[] } | null {
  const cleaned = raw.replace(/\(\d+f,\s*\d+p\)/gi, '').replace(/\s+/g, ' ').trim();
  if (/^Human/i.test(cleaned)) return null;
  // Section 4.1 explicitly labels Llama 3.1 70B Instruct alone as a text-only unimodal blind control.
  if (/^Llama\s*3\.1\s*70B\s*Instruct$/i.test(cleaned)) return null;
  if (/^&\s*Llama\s*3\.1\s*70B\s*Instruct$/i.test(cleaned)) {
    return {
      model: 'LLaVA-1.5-13B + Llama-3.1-70B-Instruct',
      models: ['LLaVA-1.5-13B', 'Llama-3.1-70B-Instruct'],
    };
  }
  // Footnote 4 (p. 11603) specifies exact API snapshots used throughout the paper.
  if (/^GPT-4o$/i.test(cleaned)) return { model: 'gpt-4o-2024-08-06' };
  if (/^Claude\s*3\.5\s*Sonnet$/i.test(cleaned)) return { model: 'claude-3-5-sonnet-20240620' };
  if (/^Gemini\s*1\.5\s*Pro$/i.test(cleaned)) return { model: 'gemini-1.5-pro-001' };
  if (/^Qwen2-VL\s*72B$/i.test(cleaned)) return { model: 'Qwen2-VL-72B' };
  if (/^VideoLLaMA2\s*72B$/i.test(cleaned)) return { model: 'VideoLLaMA2-72B' };
  return { model: guardSnapshot(cleaned) };
}

export default {
  benchmark: 'promqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ProMQA (ACL Anthology 2025.naacl-long.579, Table 10), licensed under CC BY 4.0.',
  parts: {
    clean: { name: 'Clean Steps', group: 'Previous Step', unit: '%', better: 'higher' },
    noisy: { name: 'Noisy Steps', group: 'Previous Step', unit: '%', better: 'higher' },
    missing: { name: 'Missing', group: 'Question Type', unit: '%', better: 'higher' },
    next: { name: 'Next', group: 'Question Type', unit: '%', better: 'higher' },
    order: { name: 'Order', group: 'Question Type', unit: '%', better: 'higher' },
    measurement: { name: 'Measurement', group: 'Question Type', unit: '%', better: 'higher' },
    preparation: { name: 'Preparation', group: 'Question Type', unit: '%', better: 'higher' },
    technique: { name: 'Technique', group: 'Question Type', unit: '%', better: 'higher' },
    temperature: { name: 'Temperature', group: 'Question Type', unit: '%', better: 'higher' },
    timing: { name: 'Timing', group: 'Question Type', unit: '%', better: 'higher' },
  },
  headline:
    'Average GPT-4o LLM-as-a-Judge score (0 to 100 scale) across all 401 ProMQA examples in Table 10 of the ProMQA paper (NAACL 2025), excluding the text-only Llama 3.1 70B unimodal control and the 20-sample human baseline. Higher is better.',
  aliases: {
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'gemini-1.5-pro-001': 'gemini-1-5-pro-may-2024',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /clean\s+noisy\s+missing\s+next\s+order/i, /Table 10:/i, 3000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const norm = normalizeModel(r.label);
      if (!norm) continue;
      const [avg, clean, noisy, missing, next, order, measurement, preparation, technique, temperature, timing] = r.nums;
      const row: LeaderboardRow = {
        model: guardSnapshot(norm.model),
        score: avg,
        metrics: { clean, noisy, missing, next, order, measurement, preparation, technique, temperature, timing },
      };
      if (norm.models) row.models = norm.models;
      rows.push(row);
    }
    if (rows.length !== 6) throw new Error(`promqa: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
