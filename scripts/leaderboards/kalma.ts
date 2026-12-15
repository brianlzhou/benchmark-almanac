import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.28.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-acl.28/';

function mapRow(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  if (/^GPT-4\s*\(0\.5\)$/i.test(s)) return { model: 'GPT-4 (0314)', setting: 'temp 0.5' };
  const cg = s.match(/^ChatGPT\s*\((0\.\d)\)$/i);
  if (cg) return { model: 'GPT-3.5-Turbo (0301)', setting: `temp ${cg[1]}` };
  if (/^LLaM[aA]-7B$/i.test(s)) return { model: 'LLaMA-7B' };
  if (/^LLaM[aA]-13B$/i.test(s)) return { model: 'LLaMA-13B' };
  if (/^Vicuna-13B$/i.test(s)) return { model: 'Vicuna-13B (version unspecified)' };
  return { model: s };
}

export default {
  benchmark: 'kalma',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from KaLMA (ACL Anthology 2024.findings-acl.28, Tables 3 and 4), licensed under CC BY 4.0.',
  stats: {
    macroF1: { name: 'Macro Citation F1', unit: '%', better: 'higher' },
    alignment: { name: 'Text-Citation Alignment', unit: '%', better: 'higher' },
    correctness: { name: 'Micro Correctness', unit: '%', better: 'higher' },
    microPrecision: { name: 'Micro Precision', unit: '%', better: 'higher' },
    microRecall: { name: 'Micro Recall', unit: '%', better: 'higher' },
    macroPrecision: { name: 'Macro Precision', unit: '%', better: 'higher' },
    macroRecall: { name: 'Macro Recall', unit: '%', better: 'higher' },
    coherence: { name: 'Text Coherence (G-Eval)', unit: 'score', better: 'higher' },
    consistency: { name: 'Text Consistency (G-Eval)', unit: 'score', better: 'higher' },
    fluency: { name: 'Text Fluency (G-Eval)', unit: 'score', better: 'higher' },
    relevance: { name: 'Text Relevance (G-Eval)', unit: 'score', better: 'higher' },
  },
  headline:
    'Micro citation F1 (%) averaged over 3 runs on BioKaLMA specific questions in Table 3 of the KaLMA paper (Findings of ACL 2024), with Macro F1, text-citation alignment, precision, recall, and Table 4 G-Eval text quality scores (1 to 5 scale) in stats. Higher is better. Section 5 specifies gpt-4-0314 and gpt-3.5-turbo-0301, while Vicuna-13B lacks a minor version.',
  aliases: {
    'GPT-4 (0314)': 'gpt-4-mar-2023',
    'GPT-3.5-Turbo (0301)': 'gpt-3-5-turbo-mar-2023',
    'LLaMA-7B': 'llama-7b',
    'LLaMA-13B': 'llama-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3 = sliceBetween(text, /Model\s+Align\.\s+Corr\.\s+Prec\./i, /Table 3:\s*Citation Quality/i, 3000);
    const t4 = sliceBetween(text, /Model\s+Coh\.\s+Con\.\s+Flu\.\s+Rel\./i, /Table 4:\s*Evaluation on generated text quality/i, 2000);

    const textQual = new Map<string, { coh: number; con: number; flu: number; rel: number }>();
    const t4Re = /(GPT-4\s*\(0\.5\)|ChatGPT\s*\(0\.\d\)|Alpaca-7B|LLaMa-7B|LLaMa-13B|Vicuna-13B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of t4.split(/\r?\n/)) {
      const m = line.match(t4Re);
      if (!m) continue;
      const mapped = mapRow(m[1]);
      const key = `${mapped.model}\0${mapped.setting ?? ''}`;
      textQual.set(key, {
        coh: Number(m[2]),
        con: Number(m[3]),
        flu: Number(m[4]),
        rel: Number(m[5]),
      });
    }

    const rows: LeaderboardRow[] = [];
    const t3Re =
      /^\s*(GPT-4\s*\(0\.5\)|ChatGPT\s*\(0\.\d\)|Alpaca-7B|LLaMA-7B|LLaMA-13B|Vicuna-13B)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\(\d+\.\d+\)\s+(\d+\.\d+)\s*$/;
    for (const line of t3.split(/\r?\n/)) {
      const m = line.match(t3Re);
      if (!m) continue;
      const mapped = mapRow(m[1]);
      const key = `${mapped.model}\0${mapped.setting ?? ''}`;
      const tq = textQual.get(key);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: Number(m[6]),
        metrics: {
          alignment: Number(m[2]),
          correctness: Number(m[3]),
          microPrecision: Number(m[4]),
          microRecall: Number(m[5]),
          macroPrecision: Number(m[7]),
          macroRecall: Number(m[8]),
          macroF1: Number(m[9]),
          ...(tq
            ? {
                coherence: tq.coh,
                consistency: tq.con,
                fluency: tq.flu,
                relevance: tq.rel,
              }
            : {}),
        },
      });
    }

    if (rows.length !== 8) {
      throw new Error(`kalma: expected 8 rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
