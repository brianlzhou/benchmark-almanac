import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// BiBi Model AI Benchmark Lab, 15 December 2026 blind scores, CC BY 4.0. https://www.bibimodel.com/leaderboard/
const rows: LeaderboardRow[] = [
  {
    model: 'MiniMax H3',
    score: 76,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job1: 76,
      job1Quality: 57,
      job1Reliability: 100,
      job1Cost: 0.5,
      job2: 76,
      job2Quality: 66,
      job2Reliability: 83,
      job2Cost: 1,
    },
  },
  {
    model: 'Gemini Omni 1.1 Flash',
    score: 73,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job2: 75,
      job2Quality: 65,
      job2Reliability: 100,
      job2Cost: 1.5,
      job1: 71,
      job1Quality: 58,
      job1Reliability: 94,
      job1Cost: 0.75,
    },
  },
  {
    model: 'Wan 3.0',
    score: 73,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job2: 73,
      job2Quality: 58,
      job2Reliability: 83,
      job2Cost: 0.88,
      job1: 72,
      job1Quality: 57,
      job1Reliability: 81,
      job1Cost: 0.5,
    },
  },
  {
    model: 'Grok Video 1.5',
    score: 68,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job1: 73,
      job1Quality: 66,
      job1Reliability: 100,
      job1Cost: 1.13,
      job2: 62,
      job2Quality: 55,
      job2Reliability: 83,
      job2Cost: 2.25,
    },
  },
  {
    model: 'Kling 4.0',
    score: 60,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job1: 69,
      job1Quality: 54,
      job1Reliability: 88,
      job1Cost: 0.64,
      job2: 51,
      job2Quality: 62,
      job2Reliability: 33,
      job2Cost: 3.38,
    },
  },
  {
    model: 'Seedance 2.5',
    score: 58,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job1: 65,
      job1Quality: 59,
      job1Reliability: 100,
      job1Cost: 1.75,
      job2: 51,
      job2Quality: 48,
      job2Reliability: 67,
      job2Cost: 3.5,
    },
  },
  {
    model: 'FLUX 3 Video',
    score: 57,
    setting: 'Blind grading · all 2 jobs',
    link: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/blob/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
    metrics: {
      job1: 59,
      job1Quality: 51,
      job1Reliability: 88,
      job1Cost: 1.5,
      job2: 55,
      job2Quality: 47,
      job2Reliability: 83,
      job2Cost: 3,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'bibi-model-video',
  url: 'https://www.bibimodel.com/leaderboard/',
  feed: 'https://huggingface.co/datasets/fobell/bibimodel-ai-benchmark/raw/874416d994de9aa8b1b316543f5ea27f14839365/data/blind_scores.csv',
  terms:
    'BiBi Model AI Benchmark Lab, 15 December 2026 blind scores, CC BY 4.0. https://www.bibimodel.com/leaderboard/',
  headline:
    'We take the mean across all 2 jobs and round to a whole point, as the board does for its top three. Only models with all jobs qualify.',
  exactMetrics: [
    'job1',
    'job1Cost',
    'job1Quality',
    'job1Reliability',
    'job2',
    'job2Cost',
    'job2Quality',
    'job2Reliability',
  ],
  parts: {
    job1: {
      name: 'Realistic human video (5 s)',
      unit: 'score',
      better: 'higher',
    },
    job2: {
      name: 'Vertical product video ads (10 s)',
      unit: 'score',
      better: 'higher',
    },
  },
  stats: {
    job1Quality: {
      name: 'Realistic human video (5 s) · blind quality',
      unit: 'score',
      better: 'higher',
    },
    job1Reliability: {
      name: 'Realistic human video (5 s) · reliability',
      unit: '%',
      better: 'higher',
    },
    job1Cost: {
      name: 'Realistic human video (5 s) · cost per usable output',
      unit: 'usd',
      better: 'lower',
    },
    job2Quality: {
      name: 'Vertical product video ads (10 s) · blind quality',
      unit: 'score',
      better: 'higher',
    },
    job2Reliability: {
      name: 'Vertical product video ads (10 s) · reliability',
      unit: '%',
      better: 'higher',
    },
    job2Cost: {
      name: 'Vertical product video ads (10 s) · cost per usable output',
      unit: 'usd',
      better: 'lower',
    },
  },
  async fetch() {
    return chartRows(board.feed, 'c2c5a9f95ba57da6798e83e1c911210841de36947f9e22a63241c438e664e44e', rows);
  },
};
export default board;
