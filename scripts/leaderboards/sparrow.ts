import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.160.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2310.14557';

interface ColSpec {
  idx: number;
  model: string;
  mtIdx?: number;
}

// Column order in Table 3 (18 numeric columns); skips col 0 (Random) and cols 1..4 (task-fine-tuned encoders)
// so all 10 emitted rows are comparable zero-shot LLMs, folding cols 7, 12, 17 (MT prompt variants) into stats.
// Exact checkpoints verified from Section 4 and Appendix B: BLOOM/BLOOMZ 7.1B, mT5-XL/mT0-XL (3.7B),
// LLaMA 7B, ChatGPT = gpt-3.5-turbo-0301. Vicuna-7B minor version is unspecified.
const COLS: ColSpec[] = [
  { idx: 5, model: 'BLOOM-7B1' },
  { idx: 6, model: 'BLOOMZ-7B1', mtIdx: 7 },
  { idx: 8, model: 'BLOOMZ-7B1-P3' },
  { idx: 9, model: 'BLOOM-7B1-Bactrian' },
  { idx: 10, model: 'mT5-XL' },
  { idx: 11, model: 'mT0-XL', mtIdx: 12 },
  { idx: 13, model: 'LLaMA-7B' },
  { idx: 14, model: 'Alpaca-7B' },
  { idx: 15, model: 'Vicuna-7B (version unspecified)' },
  { idx: 16, model: 'gpt-3.5-turbo-0301', mtIdx: 17 },
];

export default {
  benchmark: 'sparrow',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SPARROW (ACL Anthology 2023.emnlp-main.160, Table 3), licensed under CC BY 4.0.',
  parts: {
    antisocial: { name: 'Antisocial Language', unit: 'score', better: 'higher' },
    emotion: { name: 'Emotion', unit: 'score', better: 'higher' },
    humor: { name: 'Humor', unit: 'score', better: 'higher' },
    ironySarcasm: { name: 'Irony and Sarcasm', unit: 'score', better: 'higher' },
    sentiment: { name: 'Sentiment', unit: 'score', better: 'higher' },
    subjectivity: { name: 'Subjectivity', unit: 'score', better: 'higher' },
  },
  stats: {
    mtPromptScore: { name: 'SPARROW Score (Translated Prompts)', unit: 'score', better: 'higher' },
  },
  headline:
    'Aggregate SPARROW Test-S score (0 to 100 macro-average across 169 datasets) in Table 3 of the SPARROW paper (EMNLP 2023) for the ten zero-shot English-prompt LLMs, with machine-translated prompt scores in stats. Task-fine-tuned multilingual encoders and Random are excluded. Higher is better.',
  aliases: {
    'BLOOM-7B1': 'bloom-7b1',
    'BLOOMZ-7B1': 'bloomz-7b1',
    'mT5-XL': 'mt5-xl',
    'mT0-XL': 'mt0-xl',
    'LLaMA-7B': 'llama-7b',
    'gpt-3.5-turbo-0301': 'gpt-3-5-turbo-mar-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Rand\.\s+Finetuning\s+Zero-shot/i, /Table 3:\s*SPARROW benchmark Test-S/i, 6000);
    const byTask: Record<string, number[]> = {};
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:I&S\s+)?(AS|Emotion|Humor|I&S|Sentiment|Subjectivity|SPARROW)\s+((?:\d+\.\d+\s+){17}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      byTask[m[1]] = m[2].trim().split(/\s+/).map(Number);
    }
    for (const key of ['AS', 'Emotion', 'Humor', 'I&S', 'Sentiment', 'Subjectivity', 'SPARROW']) {
      if (!byTask[key] || byTask[key].length !== 18) {
        throw new Error(`sparrow: missing or malformed row ${key} in Table 3`);
      }
    }
    return COLS.map((c) => {
      const metrics: Record<string, number> = {
        antisocial: byTask.AS[c.idx],
        emotion: byTask.Emotion[c.idx],
        humor: byTask.Humor[c.idx],
        ironySarcasm: byTask['I&S'][c.idx],
        sentiment: byTask.Sentiment[c.idx],
        subjectivity: byTask.Subjectivity[c.idx],
      };
      if (c.mtIdx !== undefined) {
        metrics.mtPromptScore = byTask.SPARROW[c.mtIdx];
      }
      return {
        model: guardSnapshot(c.model),
        score: byTask.SPARROW[c.idx],
        metrics,
      };
    });
  },
} satisfies Leaderboard;
