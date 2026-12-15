// Voice Agent LLM Benchmark (Hamming AI): cascaded voice-agent text brain evaluation across Logic, Phrasing,
// Security, Response time, and Price per minute. Transcribed from the published benchmark chart image (2 passes,
// SHA-256 verified). Headline is the mean of Logic, Phrasing, and Security (0–100).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://hamming.ai/blog/voice-agent-llm-benchmark';
const IMG = 'https://hamming.ai/images/voice-agent-llm-benchmark.png';
const SHA256 = '46fe8e4ffca038ee01d050458a143b2e2dca2ea7810aa07978014d9e9d8b6775';
const DATE = '2026-11-13';

const RAW: [model: string, responseTime: number, pricePerMin: number, logic: number, phrasing: number, security: number][] = [
  ['Tell-1', 0.63, 0.035, 98.0, 95.8, 93.1],
  ['GPT 5.6 Terra', 1.05, 0.064, 97.5, 93.2, 96.1],
  ['GPT-6.1 Terra', 1.33, 0.032, 97.2, 95.3, 94.1],
  ['GPT-6 Luna', 1.34, 0.0032, 92.8, 80.8, 81.4],
  ['Gemini 3.5 Flash Lite', 1.41, 0.0096, 93.5, 87.9, 85.3],
  ['GPT-4.1', 1.42, 0.045, 94.6, 70.0, 85.3],
  ['Claude 5.5 Haiku', 1.47, 0.0032, 95.0, 79.7, 92.2],
  ['Gemini 3.6 Flash', 1.66, 0.024, 96.4, 82.8, 93.1],
  ['GPT-6.1 Sol', 2.15, 0.064, 97.4, 92.3, 95.9],
  ['Claude 5.5 Sonnet', 2.32, 0.064, 98.7, 88.8, 97.1],
  ['Claude 5.5 Opus', 2.45, 0.128, 97.1, 88.4, 97.1],
  ['Gemini 3.8 Flash', 3.26, 0.048, 97.7, 87.5, 93.1],
  ['Gemini 4 Argon', 9.35, 0.128, 97.4, 87.7, 93.1],
];

const board: Leaderboard = {
  benchmark: 'voice-agent-llm-benchmark-hamming',
  static: 'paper',
  url: PAGE,
  feed: IMG,
  headline: 'Mean of Logic, Phrasing, and Security scores (0–100)',
  terms: 'Published by Hamming AI on hamming.ai/blog/voice-agent-llm-benchmark; source attribution applies.',
  parts: {
    logic: { name: 'Logic', group: 'Quality' },
    phrasing: { name: 'Phrasing', group: 'Quality' },
    security: { name: 'Security', group: 'Quality' },
  },
  stats: {
    responseTime: { name: 'Median response time', unit: 'seconds', better: 'lower' },
    pricePerMin: { name: 'LLM price per minute', unit: 'usd', better: 'lower' },
  },
  async fetch() {
    return checked(
      await chartRows(
        IMG,
        SHA256,
        RAW.map(([model, responseTime, pricePerMin, logic, phrasing, security]) => ({
          model,
          score: +((logic + phrasing + security) / 3).toFixed(2),
          date: DATE,
          metrics: { logic, phrasing, security, responseTime, pricePerMin },
        })),
      ),
      13,
    );
  },
};

export default board;
