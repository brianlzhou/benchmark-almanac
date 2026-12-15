// MiniMax M2.5, RISE panel. Checked the printed labels in the light and dark figures.
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const image = 'https://raw.githubusercontent.com/MiniMax-AI/MiniMax-M2.5/main/figures/bench_5.png';
const digest = '3f333175283d27ee445c80c2b4dfca372d5cee60453a1d1e99bc9b54d5bec8a3';

export default {
  benchmark: 'rise',
  static: 'paper',
  url: 'https://huggingface.co/MiniMaxAI/MiniMax-M2.5',
  feed: image,
  terms: 'MiniMax publishes the comparison in its public M2.5 release under a modified MIT license.',
  headline: 'MiniMax evaluates search with Playwright browser tools on the WebExplorer framework. The RISE panel gives one score per model.',
  reference: ['WebExplorer'],
  fetch: () => chartRows(image, digest, [
    { model: 'MiniMax M2.5', score: 50.2, harness: 'WebExplorer' },
    { model: 'MiniMax M2.1', score: 34, harness: 'WebExplorer' },
    { model: 'Claude Opus 4.5', score: 50.5, harness: 'WebExplorer' },
    { model: 'Claude Opus 4.6', score: 62.5, harness: 'WebExplorer' },
    { model: 'Gemini 3 Pro', score: 36.8, harness: 'WebExplorer' },
    { model: 'GPT-5.2', score: 50, harness: 'WebExplorer' },
  ]),
} satisfies Leaderboard;
