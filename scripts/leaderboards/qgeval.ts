import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.658.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.05707';

export default {
  benchmark: 'qgeval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from QGEval (EMNLP 2024, Table 4), licensed under CC BY 4.0.',
  parts: {
    fluency: { name: 'Fluency', unit: 'score', better: 'higher' },
    clarity: { name: 'Clarity', unit: 'score', better: 'higher' },
    conciseness: { name: 'Conciseness', unit: 'score', better: 'higher' },
    relevance: { name: 'Relevance', unit: 'score', better: 'higher' },
    consistency: { name: 'Consistency', unit: 'score', better: 'higher' },
    answerability: { name: 'Answerability', unit: 'score', better: 'higher' },
    answer_consistency: { name: 'Answer Consistency', unit: 'score', better: 'higher' },
    zeroshot_avg: { name: 'Zero-Shot Average', unit: 'score', better: 'higher' },
  },
  headline:
    'Average human annotation score (1 to 3 scale) across seven question generation quality dimensions in Table 4 of the QGEval paper (EMNLP 2024), covering fine-tuned/LoRA baselines and few-shot prompted LLMs (with zero-shot average included in parts where evaluated). Higher is better. GPT-4 maps to GPT-4-1106-preview per Table 4 caption, while undated GPT-3.5-turbo is guarded and fine-tuned/LoRA checkpoints are kept separate from base catalog models.',
  aliases: {
    'Flan-T5-XXL': 'flan-t5-xxl',
    'GPT-4-1106-preview': 'gpt-4-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Models\s+Flu\.\s+Clar\.\s+Conc\./i, /Table 4:/i, 4000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8, skipRe: /^(?:Reference|Avg\.?)$/i });
    const zeroMap = new Map<string, number>();
    for (const r of parsed) {
      if (/-zeroshot$/i.test(r.label)) {
        zeroMap.set(r.label.replace(/-zeroshot$/i, '').toLowerCase(), r.nums[7]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (/-zeroshot$/i.test(r.label)) continue;
      const [fluency, clarity, conciseness, relevance, consistency, answerability, answer_consistency, avg] = r.nums;
      const baseKey = r.label.replace(/-fewshot$/i, '').toLowerCase();
      let model = r.label;
      if (/^GPT-4-fewshot$/i.test(model)) model = 'GPT-4-1106-preview';
      else if (/^GPT-3\.5-turbo-fewshot$/i.test(model)) model = 'GPT-3.5-Turbo (snapshot unspecified)';
      else if (/^Flan-T5-XXL-fewshot$/i.test(model)) model = 'Flan-T5-XXL';
      else if (/^Flan-T5-XL-fewshot$/i.test(model)) model = 'Flan-T5-XL';
      const metrics: Record<string, number> = {
        fluency,
        clarity,
        conciseness,
        relevance,
        consistency,
        answerability,
        answer_consistency,
      };
      const zs = zeroMap.get(baseKey);
      if (zs !== undefined) metrics.zeroshot_avg = zs;
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length !== 12) throw new Error(`qgeval: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
