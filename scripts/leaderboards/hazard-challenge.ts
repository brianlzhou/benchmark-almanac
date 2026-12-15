import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §3.3 Evaluation metrics (S3.SS3.p5), §5.1 Experimental Setup, §5.2 Baselines and §5.3 results. Table 1 (S5.T1). Appendices B–C Tables 2–3.
const rows: PaperComponents[] = [
  {
    model: 'HAZARD RL (PPO)',
    metrics: {
      fire: 46.1,
      fireStep: 277.3,
      fireDamage: 33.6,
      flood: 35.0,
      floodStep: 252.5,
      floodDamage: 71.7,
      wind: 12.4,
      windStep: 889.5,
    },
    setting: 'Without Perception',
  },
  {
    model: 'Llama-13b-chat (version unspecified)',
    metrics: {
      fire: 70.2,
      fireStep: 173.8,
      fireDamage: 24.0,
      flood: 42.6,
      floodStep: 179.6,
      floodDamage: 71.2,
      wind: 9.6,
      windStep: 1255.6,
    },
    harness: 'HAZARD LLM-based agent',
    params: 13,
    setting: 'Without Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
  {
    model: 'GPT-3.5-turbo (August 3 version)',
    metrics: {
      fire: 70.9,
      fireStep: 170.4,
      fireDamage: 20.3,
      flood: 44.3,
      floodStep: 156.6,
      floodDamage: 63.7,
      wind: 23.5,
      windStep: 735.0,
    },
    harness: 'HAZARD LLM-based agent',
    setting: 'Without Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
  {
    model: 'GPT-4 (version unspecified)',
    metrics: {
      fire: 77.8,
      fireStep: 159.9,
      fireDamage: 15.9,
      flood: 45.7,
      floodStep: 142.9,
      floodDamage: 64.9,
      wind: 31.1,
      windStep: 590.1,
    },
    harness: 'HAZARD LLM-based agent',
    setting: 'Without Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
  {
    model: 'HAZARD RL (PPO)',
    metrics: {
      fire: 45.8,
      fireStep: 241.8,
      fireDamage: 35.3,
      flood: 33.1,
      floodStep: 256.6,
      floodDamage: 77.0,
      wind: 8.5,
      windStep: 1044.9,
    },
    setting: 'With Perception',
  },
  {
    model: 'Llama-13b-chat (version unspecified)',
    metrics: {
      fire: 56.2,
      fireStep: 192.6,
      fireDamage: 21.4,
      flood: 34.1,
      floodStep: 193.1,
      floodDamage: 69.9,
      wind: 16.2,
      windStep: 1090.1,
    },
    harness: 'HAZARD LLM-based agent',
    params: 13,
    setting: 'With Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
  {
    model: 'GPT-3.5-turbo (August 3 version)',
    metrics: {
      fire: 63.5,
      fireStep: 166.6,
      fireDamage: 13.5,
      flood: 38.5,
      floodStep: 160.0,
      floodDamage: 56.5,
      wind: 16.2,
      windStep: 804.9,
    },
    harness: 'HAZARD LLM-based agent',
    setting: 'With Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
  {
    model: 'GPT-4 (version unspecified)',
    metrics: {
      fire: 67.7,
      fireStep: 158.5,
      fireDamage: 16.1,
      flood: 38.2,
      floodStep: 153.8,
      floodDamage: 51.3,
      wind: 33.9,
      windStep: 555.8,
    },
    harness: 'HAZARD LLM-based agent',
    setting: 'With Perception, zero-shot, temperature 0.7, top p 1.0, max 512 tokens',
  },
];

const board: Leaderboard = {
  benchmark: 'hazard-challenge',
  url: 'https://arxiv.org/abs/2401.12975',
  feed: 'https://arxiv.org/html/2401.12975',
  terms: 'Results from arXiv:2401.12975.',
  static: 'paper',
  headline:
    'We average the three rescued-value percentages equally for each agent, separately for the two perception settings.',
  harnesses: 'system',
  parts: {
    fire: { name: 'Fire · rescued value', unit: '%', better: 'higher', group: 'Scenario' },
    flood: { name: 'Flood · rescued value', unit: '%', better: 'higher', group: 'Scenario' },
    wind: { name: 'Wind · rescued value', unit: '%', better: 'higher', group: 'Scenario' },
  },
  stats: {
    fireStep: { name: 'Fire · average steps', unit: 'count', better: 'lower' },
    floodStep: { name: 'Flood · average steps', unit: 'count', better: 'lower' },
    windStep: { name: 'Wind · average steps', unit: 'count', better: 'lower' },
    fireDamage: { name: 'Fire · damage rate', unit: '%', better: 'lower' },
    floodDamage: { name: 'Flood · damage rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8d696b4273a565fa3264d87c6e2e141aebfebc89b829cbbef630b7fac6c4eb7f',
      completePaperScores(rows, { kind: 'mean', keys: ['fire', 'flood', 'wind'] }),
    );
  },
};
export default board;
