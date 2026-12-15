import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Full model names from Section 4 and References of the paper
const MODEL_MAP: Record<string, string> = {
  'Grok-4 Fast': 'Grok 4 Fast',
  'GPT-5.2': 'GPT-5.2',
  'Claude Sonnet 4.5': 'Claude Sonnet 4.5',
  'Qwen3 VL': 'Qwen3-VL (size unspecified)',
  'Gemini 3.0 Flash': 'Gemini 3 Flash',
  'Mistral Large': 'Mistral Large 3',
  'Llama 3.3 70B': 'Llama 3.3 70B Instruct',
  'DeepSeek V3.2': 'DeepSeek-V3.2',
};

const board: Leaderboard = {
  benchmark: 'indica',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.249/',
  feed: 'https://aclanthology.org/2026.acl-long.249.pdf',
  terms: 'Table 3 from the Indica paper in ACL 2026 (CC BY 4.0).',
  headline: 'Overall accuracy (Fully Correct plus 0.5 times Partially Correct) on Region-Anchored Short Answer (RASA) across 1,630 Indian regional cultural questions.',
  stats: {
    fullCorrect: { name: 'Fully Correct', unit: '%', better: 'higher' },
    partialCorrect: { name: 'Partially Correct', unit: '%', better: 'higher' },
    incorrect: { name: 'Incorrect', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Full\s+Partial\s+Incorr\.\s+Overall/, /Table\s+3:\s*Model performance on RASA/, 2500);
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    const rows: LeaderboardRow[] = [];

    for (const r of parsed) {
      const [fullCorrect, partialCorrect, incorrect, overall] = r.nums;
      const key = cleanCell(r.label);
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: overall,
        metrics: { fullCorrect, partialCorrect, incorrect },
      });
    }

    if (rows.length < 8) throw new Error(`Indica Table 3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
