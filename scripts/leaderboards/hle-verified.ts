// The paper's Table 2 uses text-only Full. That separate result belongs to
// hle-verified-text-full. Google's methods, p. 3, specify exactly 668 + 1,143
// questions with 689 uncertain items excluded. Both charts are on page 5.
// https://storage.googleapis.com/deepmind-media/gemini/gemini_3-8_flash_model_evaluation.pdf
// https://storage.googleapis.com/deepmind-media/gemini/gemini_3-7_flash_model_evaluation.pdf
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const current = 'https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-8-Flash-Model-Card.pdf';
const previous = 'https://storage.googleapis.com/deepmind-media/Model-Cards/Gemini-3-7-Flash-Model-Card.pdf';
const board: Leaderboard = {
  benchmark: 'hle-verified', static: 'paper', host: 'Google DeepMind',
  url: 'https://deepmind.google/models/model-cards/gemini-3-8-flash/', feed: current,
  terms: 'Google DeepMind publishes its evaluation on page 5 of its Gemini 3.8 Flash and 3.7 Flash model cards.',
  headline: 'Google DeepMind measured accuracy on 1,811 verified or revised items. It excluded 689 uncertain items. Filters blocked many questions for Sonnet 5 and a few for Opus 5.',
  async fetch() {
    const latest = await chartRows(current, 'fd9b9494c8cb0da6dc16777c3df70d9f9226708e08ba7c9337222207c5d482af', [
      {model: 'Gemini 3.8 Flash', score: 54.9}, {model: 'Gemini 3.7 Flash', score: 53.6},
      {model: 'Claude Opus 5', score: 54.4}, {model: 'Claude Sonnet 5', score: 31.0},
      {model: 'GPT-5.6 Sol', score: 54.5}, {model: 'GPT-5.6 Terra', score: 51.1},
    ]);
    // Three repeated scores agree. The 3.7 card alone adds Gemini 3.6 Flash.
    // It gives no Muse Spark score.
    const prior = await chartRows(previous, '6d7f1347e7f55d44a634bef40bd96fd3e70d331826382c75733b633af3be9aef', [
      {model: 'Gemini 3.6 Flash', score: 51.2, link: previous + '#page=5'},
    ]);
    return checked([...latest.map(row => ({...row, link: current + '#page=5'})), ...prior], 7);
  },
};
export default board;
