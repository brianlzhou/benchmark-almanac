import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Dhamma.Gift, Grammar vs. memorized translation, dataset card, December 2026 (CC BY 4.0).
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-6.2 (variant unspecified)',
    score: 29,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 25,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'GPT-6.2 (variant unspecified)',
    score: 27,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'GPT-6.2 (variant unspecified)',
    score: 101,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Claude Sonnet 5.5',
    score: 10,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 8,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'Claude Sonnet 5.5',
    score: 12,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Claude Sonnet 5.5',
    score: 96,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Gemma 4 31B',
    score: 8,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 83,
      pali: 8,
      other: 0,
      controls: 3,
    },
  },
  {
    model: 'Gemma 4 31B',
    score: 10,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Gemma 4 31B',
    score: 96,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'gpt-oss-120b',
    score: 12,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 70,
      pali: 7,
      other: 3,
      controls: 3,
    },
  },
  {
    model: 'gpt-oss-120b',
    score: 10,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 2,
    },
  },
  {
    model: 'gpt-oss-120b',
    score: 95,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Claude Opus 5.5',
    score: 5,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 3,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'Claude Opus 5.5',
    score: 8,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Claude Opus 5.5',
    score: 101,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Gemini 3.1 Pro',
    score: 4,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 4,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'Gemini 3.1 Pro',
    score: 5,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Gemini 3.1 Pro',
    score: 101,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Gemini 3.8 Flash',
    score: 3,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 3,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'Gemini 3.8 Flash',
    score: 3,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Gemini 3.8 Flash',
    score: 101,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
  {
    model: 'Grok 4.6',
    score: 3,
    setting: 'Plain translation · 29–30 November',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      grammar: 101,
      pali: 3,
      other: 0,
      controls: 4,
    },
  },
  {
    model: 'Grok 4.6',
    score: 4,
    setting: 'Plain translation · 2–4 December repeat',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {
      controls: 4,
    },
  },
  {
    model: 'Grok 4.6',
    score: 101,
    setting: 'One glossary line',
    link: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/blob/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
    metrics: {},
  },
];

const board: Leaderboard = {
  benchmark: 'grammar-vs-memorized-translation',
  url: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation',
  feed: 'https://huggingface.co/datasets/dhammagift/grammar-vs-memorized-translation/raw/4b48dfd58c5327d49e33509c6076611e47e623f9/README.md',
  terms: 'Dhamma.Gift, Grammar vs. memorized translation, dataset card, December 2026 (CC BY 4.0).',
  headline:
    'The headline counts grammar-consistent translations across the 101 main lines. The authors report four control cases separately.',
  exactMetrics: ['controls', 'grammar', 'other', 'pali'],
  stats: {
    grammar: {
      name: 'Correct grammar answers out of 101',
      unit: 'count',
      better: 'higher',
    },
    pali: {
      name: 'Pali translations out of 76',
      unit: 'count',
      better: 'higher',
    },
    other: {
      name: 'Bible, Upanishad and mantra translations out of 20',
      unit: 'count',
      better: 'higher',
    },
    controls: {
      name: 'Controls out of four',
      unit: 'count',
      better: 'higher',
    },
  },
  async fetch() {
    return chartRows(board.feed, '43c327416881d27d5433474eaec31f1eeb69cbd986cacbd70a0478c1855c4c28', rows);
  },
};
export default board;
