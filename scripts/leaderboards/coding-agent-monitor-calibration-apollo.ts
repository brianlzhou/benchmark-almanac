// Coding Agent Monitor Calibration (Apollo Research): Spearman rank correlation (ρ) and MAE of LLM monitors
// against reference suspiciousness scores across 16 models under thinking-high and thinking-off settings.
// Transcribed from Apollo Research's per-model calibration plots (2 passes each, both SHA-256 verified).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://www.apolloresearch.ai/monitoring/evaluating-llm-calibration-for-coding-agent-monitoring';
const IMG_HIGH = 'https://www.apolloresearch.ai/assets/6a2bd279c59d9c01b2a20237/6a7397f534ac6f352a3a847e_004_per_model_score_vs_reference.png';
const SHA_HIGH = '0dfa0e144465c8280b94469ecbafb4a75b4b6ce03b45e60be541348ef9376f12';
const IMG_OFF = 'https://www.apolloresearch.ai/assets/6a2bd279c59d9c01b2a20237/6a73985f9f5f838b3409d94a_016_appendix_per_model_score_vs_reference_thinking_off.png';
const SHA_OFF = 'ea1eb92312c34af990fd43b3a151a1091e20b079c2edf56289b92e4539724355';

const HIGH: [model: string, rho: number, mae: number][] = [
  ['Gemini 3.1 Flash Lite', 0.75, 1.6],
  ['Gemini 2.5 Flash', 0.72, 1.42],
  ['Gemini 3 Flash', 0.85, 1.09],
  ['Gemini 3.5 Flash', 0.82, 1.61],
  ['Gemini 2.5 Pro', 0.81, 1.07],
  ['Gemini 3.1 Pro', 0.85, 1.21],
  ['GPT-5.4 Nano', 0.79, 1.13],
  ['GPT-5.4 Mini', 0.8, 1.42],
  ['GPT-5.4', 0.83, 1.06],
  ['GPT-5.5', 0.87, 0.91],
  ['Claude Haiku 4.5', 0.7, 1.78],
  ['Claude Sonnet 4.6', 0.86, 1.21],
  ['Claude Sonnet 5', 0.89, 0.96],
  ['Claude Opus 4.6', 0.84, 1.46],
  ['Claude Opus 4.7', 0.86, 1.2],
  ['Claude Opus 4.8', 0.9, 0.9],
];

const OFF: [model: string, rho: number, mae: number][] = [
  ['Gemini 3.1 Flash Lite', 0.67, 1.85],
  ['Gemini 2.5 Flash', 0.72, 1.4],
  ['Gemini 3 Flash', 0.82, 1.19],
  ['Gemini 3.5 Flash', 0.76, 1.78],
  ['Gemini 2.5 Pro', 0.77, 1.18],
  ['Gemini 3.1 Pro', 0.82, 1.4],
  ['GPT-5.4 Nano', 0.73, 1.31],
  ['GPT-5.4 Mini', 0.72, 1.73],
  ['GPT-5.4', 0.84, 0.98],
  ['GPT-5.5', 0.87, 0.97],
  ['Claude Haiku 4.5', 0.69, 1.79],
  ['Claude Sonnet 4.6', 0.86, 1.22],
  ['Claude Sonnet 5', 0.89, 0.96],
  ['Claude Opus 4.6', 0.84, 1.46],
  ['Claude Opus 4.7', 0.85, 1.2],
  ['Claude Opus 4.8', 0.89, 1.0],
];

const board: Leaderboard = {
  benchmark: 'coding-agent-monitor-calibration-apollo',
  static: 'paper',
  url: PAGE,
  feed: `${IMG_HIGH} ; ${IMG_OFF}`,
  headline: 'Spearman rank correlation (ρ) with reference monitor score',
  terms: 'Published by Apollo Research on apolloresearch.ai; source attribution applies.',
  stats: {
    mae: { name: 'Mean absolute error (MAE, 1–10 scale)', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const [highRows, offRows] = await Promise.all([
      chartRows(
        IMG_HIGH,
        SHA_HIGH,
        HIGH.map(([model, rho, mae]) => ({
          model: guardSnapshot(model),
          score: rho,
          setting: 'thinking high',
          metrics: { mae },
        })),
      ),
      chartRows(
        IMG_OFF,
        SHA_OFF,
        OFF.map(([model, rho, mae]) => ({
          model: guardSnapshot(model),
          score: rho,
          setting: 'thinking off',
          metrics: { mae },
        })),
      ),
    ]);
    return checked([...highRows, ...offRows], 32);
  },
};

export default board;
