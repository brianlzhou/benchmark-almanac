// LingGym tests metalinguistic reasoning across 18 reference grammars by asking models to infer a
// missing word and its gloss under four input clue settings: sentence only (S), plus gloss (S+G),
// plus grammatical knowledge points (S+G+KP), and plus English translation (S+G+KP+T). Table 3
// reports overall multiple-choice accuracy (%) across all 18 languages for ten models in all four
// settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-main.69.pdf';

const models = [
  'Qwen2.5-7B',
  'Qwen2.5-32B',
  'Gemma 3 4B',
  'Gemma 3 12B',
  'Gemma 3 27B',
  'DeepSeek-R1-Distill-Qwen-7B',
  'DeepSeek-R1-Distill-Qwen-32B',
  'LLaMA3-8B',
  'LLaMA3-70B',
  'o4-mini',
];

const settingLabels: Record<string, string> = {
  S: 'Sentence only (S)',
  'S+G': 'Sentence + gloss (S+G)',
  'S+G+KP': 'Sentence + gloss + knowledge points (S+G+KP)',
  'S+G+KP+T': 'Full clues (S+G+KP+T)',
};

const board: Leaderboard = {
  benchmark: 'linggym',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.69/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.emnlp-main.69/.',
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 3: Accuracies for all languages across input settings and models.')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('Qwen2.5') || !block.includes('o4-mini')) {
      throw new Error('LingGym Table 3 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(S(?:\+G(?:\+KP(?:\+T)?)?)?)\s+((?:\d+\.\d{2}\s+){9}\d+\.\d{2})$/);
      if (!m) continue;
      const setting = settingLabels[m[1]];
      const vals = m[2].trim().split(/\s+/).map(Number);
      models.forEach((model, i) => {
        rows.push({ model, setting, score: vals[i] });
      });
    }
    return checked(rows, 40);
  },
};

export default board;
