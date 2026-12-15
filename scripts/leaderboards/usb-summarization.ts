import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.findings-emnlp.592.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2305.14296';

export default {
  benchmark: 'usb-summarization',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from USB (EMNLP 2023 Findings, Table 2), licensed under CC BY 4.0.',
  parts: {
    comp: { name: 'Multi-Sentence Compression (ROUGE)', unit: '%', better: 'higher' },
    evext: { name: 'Evidence Extraction (F1)', unit: '%', better: 'higher' },
    ext: { name: 'Extractive Summarization (AUC)', unit: '%', better: 'higher' },
    fac: { name: 'Factuality Classification (AUC)', unit: '%', better: 'higher' },
    fix: { name: 'Fixing Factuality (Exact Match)', unit: '%', better: 'higher' },
    abs: { name: 'Abstractive Summarization (ROUGE)', unit: '%', better: 'higher' },
    topic: { name: 'Topic-Based Summarization (ROUGE)', unit: '%', better: 'higher' },
    unsup: { name: 'Unsupported Span Prediction (F1)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean score (0 to 100 scale) averaged across all eight USB summarization and factuality tasks on the full test split in Table 2 of the EMNLP 2023 Findings paper. Higher is better. RoBERTa-Large (missing four tasks) is omitted. GPT-3.5-turbo maps to gpt-3.5-turbo-0301 per Footnote 5, while task-fine-tuned T5 and Flan-T5 models are kept separate from zero/few-shot catalog checkpoints.',
  aliases: {
    'Llama-13B': 'llama-13b',
    'GPT-3.5-turbo-0301': 'gpt-3-5-turbo-mar-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+COMP\s+EVEXT\s+EXT/i, /Table 2:/i, 3000);
    const rows: LeaderboardRow[] = [];
    let isFineTuned = true;
    for (const line of sec.split(/\r?\n/)) {
      if (/Fine-tuned models/i.test(line)) {
        isFineTuned = true;
        continue;
      }
      if (/Few-shot prompted LLMs/i.test(line)) {
        isFineTuned = false;
        continue;
      }
      const parsed = parsePdfRows(line, { minNums: 8, maxNums: 8 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      if (r.nums.some((v) => !Number.isFinite(v))) continue;
      const [comp, evext, ext, fac, fix, abs, topic, unsup] = r.nums;
      let model = r.label;
      if (isFineTuned) {
        model = `${model} (fine-tuned)`;
      } else if (/^GPT-3\.5-turbo$/i.test(model)) {
        model = 'GPT-3.5-turbo-0301';
      }
      rows.push({
        model,
        score: round(r.nums.reduce((a, b) => a + b, 0) / 8, 2),
        metrics: { comp, evext, ext, fac, fix, abs, topic, unsup },
      });
    }
    if (rows.length !== 7) throw new Error(`usb-summarization: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
