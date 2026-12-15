import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// arXiv 2506.22992v2 §4, Table 1 p. 5 and Table 3 p. 23, official project results
const rows: PaperComponents[] = [
  {
    model: 'Llama-4-Scout',
    metrics: {
      cubeEasy: 0.0,
      cubeHard: 0.0,
      mazeEasy: 0.0,
      mazeHard: 0.0,
      bloxEasy: 0.0,
      bloxHard: 0.0,
      temperature: 0.6,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 109.0,
    setting: 'Multi-turn',
  },
  {
    model: 'GLM-4.6V',
    metrics: {
      cubeEasy: 4.0,
      cubeHard: 0.0,
      mazeEasy: 2.5,
      mazeHard: 0.0,
      bloxEasy: 0.0,
      bloxHard: 0.0,
      temperature: 0.8,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 106.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Qwen3.6-27B',
    metrics: {
      cubeEasy: 4.0,
      cubeHard: 0.0,
      mazeEasy: 5.0,
      mazeHard: 0.0,
      bloxEasy: 4.0,
      bloxHard: 0.0,
      temperature: 1.0,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 27.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Qwen3-VL-235B',
    metrics: {
      cubeEasy: 29.6,
      cubeHard: 0.0,
      mazeEasy: 16.3,
      mazeHard: 0.6,
      bloxEasy: 5.3,
      bloxHard: 0.0,
      temperature: 0.8,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 235.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Qwen3.5-397B',
    metrics: {
      cubeEasy: 25.8,
      cubeHard: 0.0,
      mazeEasy: 40.2,
      mazeHard: 1.0,
      bloxEasy: 47.1,
      bloxHard: 0.0,
      temperature: 0.6,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 397.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Gemma-4-31B',
    metrics: {
      cubeEasy: 42.5,
      cubeHard: 0.0,
      mazeEasy: 48.5,
      mazeHard: 1.0,
      bloxEasy: 61.0,
      bloxHard: 0.0,
      temperature: 1.0,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 31.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Kimi-K2.6',
    metrics: {
      cubeEasy: 82.0,
      cubeHard: 0.0,
      mazeEasy: 82.7,
      mazeHard: 6.2,
      bloxEasy: 99.0,
      bloxHard: 2.2,
      temperature: 1.0,
      tokenLimit: 32768.0,
    },
    open: true,
    params: 1100.0,
    setting: 'Multi-turn',
  },
  {
    model: 'Grok-4.3',
    metrics: { cubeEasy: 46.7, cubeHard: 0.0, mazeEasy: 43.8, mazeHard: 0.0, bloxEasy: 25.0, bloxHard: 0.0 },
    open: false,
    setting: 'Multi-turn',
  },
  {
    model: 'Gemini-3.1-pro',
    metrics: { cubeEasy: 46.7, cubeHard: 0.0, mazeEasy: 60.0, mazeHard: 5.3, bloxEasy: 86.7, bloxHard: 8.3 },
    open: false,
    setting: 'Multi-turn · medium reasoning',
  },
  {
    model: 'GPT-5.4',
    metrics: { cubeEasy: 93.3, cubeHard: 0.0, mazeEasy: 90.5, mazeHard: 22.0, bloxEasy: 100.0, bloxHard: 0.0 },
    open: false,
    setting: 'Multi-turn · medium reasoning',
  },
];

const board: Leaderboard = {
  benchmark: 'marble-spatial',
  url: 'https://arxiv.org/pdf/2506.22992v2',
  feed: 'https://arxiv.org/pdf/2506.22992v2',
  terms: 'Results from arXiv:2506.22992v2.',
  static: 'paper',
  headline:
    'We average the six multi-turn success rates equally across easy and hard tests of Cube, Maze and Blox in the 2026 edition.',
  parts: {
    cubeEasy: { name: 'Easy', unit: '%', group: 'Cube', better: 'higher' },
    cubeHard: { name: 'Hard', unit: '%', group: 'Cube', better: 'higher' },
    mazeEasy: { name: 'Easy', unit: '%', group: 'Maze', better: 'higher' },
    mazeHard: { name: 'Hard', unit: '%', group: 'Maze', better: 'higher' },
    bloxEasy: { name: 'Easy', unit: '%', group: 'Blox', better: 'higher' },
    bloxHard: { name: 'Hard', unit: '%', group: 'Blox', better: 'higher' },
  },
  stats: {
    temperature: { name: 'Temperature', unit: 'score' },
    tokenLimit: { name: 'Maximum output tokens', unit: 'tokens' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '194da3ffbea0bcd8e424bcf9c2099f1b29d984d996a34ad84631575cc6a8a57a',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['cubeEasy', 'cubeHard', 'mazeEasy', 'mazeHard', 'bloxEasy', 'bloxHard'],
      }),
    );
  },
};
export default board;
