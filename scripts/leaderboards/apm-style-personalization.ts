import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Section 5.1 and Table 1, page 7. Default configuration in Experimental Setup.
const rows: LeaderboardRow[] = [
  {
    model: 'Llama-3.1-8B · Non-personalized',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.05,
      delta: 0.01,
      deltaSd: 0.06,
      twoWl: 1.02,
      twoWlSd: 0.06,
      twoDelta: 0.01,
      twoDeltaSd: 0.04,
    },
    score: 1.01,
  },
  {
    model: 'Llama-3.1-8B · RAG-Exemplar',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.07,
      delta: 0.01,
      deltaSd: 0.09,
      twoWl: 1.04,
      twoWlSd: 0.07,
      twoDelta: 0.03,
      twoDeltaSd: 0.09,
    },
    score: 0.99,
  },
  {
    model: 'Llama-3.1-8B · RAG-Summary',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.05,
      delta: -0.02,
      deltaSd: 0.07,
      twoWl: 1.02,
      twoWlSd: 0.05,
      twoDelta: 0.02,
      twoDeltaSd: 0.06,
    },
    score: 0.98,
  },
  {
    model: 'Llama-3.1-8B · Prompt Optim.',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.06,
      delta: -0.01,
      deltaSd: 0.15,
      twoWl: 1.07,
      twoWlSd: 0.08,
      twoDelta: 0.09,
      twoDeltaSd: 0.15,
    },
    score: 1.0,
  },
  {
    model: 'Llama-3.1-8B · Routing',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.09,
      delta: 0.65,
      deltaSd: 0.21,
      twoWl: 1.27,
      twoWlSd: 0.14,
      twoDelta: 0.32,
      twoDeltaSd: 0.14,
    },
    score: 1.4,
  },
  {
    model: 'Qwen-3.5-27B · Non-personalized',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.08,
      delta: 0.02,
      deltaSd: 0.04,
      twoWl: 1.01,
      twoWlSd: 0.07,
      twoDelta: 0.01,
      twoDeltaSd: 0.05,
    },
    score: 1.04,
  },
  {
    model: 'Qwen-3.5-27B · RAG-Exemplar',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.09,
      delta: 0.22,
      deltaSd: 0.08,
      twoWl: 1.08,
      twoWlSd: 0.09,
      twoDelta: 0.09,
      twoDeltaSd: 0.06,
    },
    score: 1.17,
  },
  {
    model: 'Qwen-3.5-27B · RAG-Summary',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.08,
      delta: 0.26,
      deltaSd: 0.16,
      twoWl: 1.12,
      twoWlSd: 0.08,
      twoDelta: 0.17,
      twoDeltaSd: 0.08,
    },
    score: 1.16,
  },
  {
    model: 'Qwen-3.5-27B · Routing',
    setting: 'One active attribute',
    trials: 10,
    metrics: {
      wlSd: 0.19,
      delta: 1.11,
      deltaSd: 0.27,
      twoWl: 1.68,
      twoWlSd: 0.18,
      twoDelta: 0.71,
      twoDeltaSd: 0.16,
    },
    score: 1.79,
  },
];

const board: Leaderboard = {
  benchmark: 'apm-style-personalization',
  url: 'https://arxiv.org/abs/2605.21063',
  feed: 'https://arxiv.org/pdf/2605.21063',
  terms: 'Results from arXiv:2605.21063.',
  static: 'paper',
  headline:
    'Win/loss ratio for personalization against the unpersonalized reference with one active attribute, excluding ties and averaging ten random mappings.',
  stats: {
    wlSd: { name: 'Win/loss ratio · SD', unit: 'score' },
    delta: { name: 'Mean score difference', unit: 'score', better: 'higher' },
    deltaSd: { name: 'Score difference · SD', unit: 'score' },
    twoWl: { name: 'Two attributes · win/loss ratio', unit: 'score', better: 'higher' },
    twoWlSd: { name: 'Two attributes · ratio SD', unit: 'score' },
    twoDelta: { name: 'Two attributes · mean score difference', unit: 'score', better: 'higher' },
    twoDeltaSd: { name: 'Two attributes · score difference SD', unit: 'score' },
  },
  async fetch() {
    return paperChartRows(board.feed, '4d811a8e5eb6d71a31cd347eac617595bf50854162c6745853e71ebbeb08b613', rows);
  },
};
export default board;
