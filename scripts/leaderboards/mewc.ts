// MiniMax M2.5, MEWC panel. Checked the printed labels in the light and dark figures.
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const image = 'https://raw.githubusercontent.com/MiniMax-AI/MiniMax-M2.5/main/figures/bench_7.png';
const digest = '8ff3840ebd22c220307a958a356b89c02c89bed3afb4ddadb37526c6e1be8998';

export default {
  benchmark: 'mewc',
  static: 'paper',
  url: 'https://huggingface.co/MiniMaxAI/MiniMax-M2.5',
  feed: image,
  terms: 'MiniMax publishes the comparison in its public M2.5 release under a modified MIT license.',
  headline: 'MiniMax compares spreadsheet output cells to the answer cells across 179 Excel competition problems. The MEWC panel gives one score per model.',
  fetch: () => chartRows(image, digest, [
    { model: 'MiniMax M2.5', score: 74.4 },
    { model: 'MiniMax M2.1', score: 55.6 },
    { model: 'Claude Opus 4.5', score: 82.1 },
    { model: 'Claude Opus 4.6', score: 89.8 },
    { model: 'Gemini 3 Pro', score: 78.7 },
    { model: 'GPT-5.2', score: 41.3 },
  ]),
} satisfies Leaderboard;
