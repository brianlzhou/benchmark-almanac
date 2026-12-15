import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Wu et al., arXiv:2612.14829v1, Tables 2–4 (CC BY 4.0).
const rows: LeaderboardRow[] = [
  {
    model: 'Gander',
    score: 18.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Main comparison',
    metrics: {
      tool: 0.36,
      arg: 0.327,
      reply: 0.189,
      natural: 0.274,
      followup: 34.9,
      latency: 4.55,
      humanOverall: 2.58,
      humanReply: 2.83,
      humanNatural: 2.52,
    },
  },
  {
    model: 'Venus-Audio',
    score: 23.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Main comparison',
    metrics: {
      tool: 0.649,
      arg: 0.637,
      reply: 0.026,
      natural: 0.074,
      followup: 4.7,
      latency: 2.21,
      humanOverall: 1.32,
      humanReply: 1.52,
      humanNatural: 1.35,
    },
  },
  {
    model: 'Venus-Omni',
    score: 22.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Main comparison',
    metrics: {
      tool: 0.566,
      arg: 0.496,
      reply: 0.048,
      natural: 0.103,
      followup: 3.3,
      latency: 19.98,
      humanOverall: 1.22,
      humanReply: 1.5,
      humanNatural: 1.13,
    },
  },
  {
    model: 'X-Live System (Base)',
    score: 37.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Main comparison',
    metrics: {
      tool: 0.75,
      arg: 0.732,
      reply: 0.324,
      natural: 0.583,
      followup: 78.1,
      latency: 1.65,
      humanOverall: 3.55,
      humanReply: 3.77,
      humanNatural: 3.22,
    },
  },
  {
    model: 'X-Live System (Dual)',
    score: 47.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Main comparison',
    metrics: {
      tool: 0.808,
      arg: 0.73,
      reply: 0.471,
      natural: 0.618,
      followup: 72.4,
      latency: 2.24,
      humanOverall: 3.77,
      humanReply: 4.05,
      humanNatural: 3.9,
    },
  },
  {
    model: 'X-Live System (Dual)',
    score: 48.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Without action embedding',
    metrics: {
      tool: 0.83,
      arg: 0.759,
      reply: 0.36,
      natural: 0.48,
      followup: 51.5,
    },
  },
  {
    model: 'X-Live System (Dual)',
    score: 48.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Depth-2 branch',
    metrics: {
      tool: 0.83,
      arg: 0.759,
      reply: 0.464,
      natural: 0.624,
      followup: 68.1,
    },
  },
  {
    model: 'X-Live System (Dual)',
    score: 47.0,
    link: 'https://arxiv.org/pdf/2612.14829#page=8',
    setting: 'Depth-8 branch',
    metrics: {
      tool: 0.794,
      arg: 0.742,
      reply: 0.513,
      natural: 0.661,
      followup: 76.7,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'asyncvoicebench',
  url: 'https://arxiv.org/abs/2612.14829',
  feed: 'https://arxiv.org/pdf/2612.14829',
  terms: 'Wu et al., arXiv:2612.14829v1, Tables 2–4 (CC BY 4.0).',
  headline:
    'Pass@1 is the fraction of episodes completed in one attempt, shown as a percentage. Automatic quality scores use 0–1. Human ratings use 1–5 on a separate 20-episode sample.',
  static: 'paper',
  stats: {
    tool: {
      name: 'Tool selection',
      unit: 'score',
      better: 'higher',
    },
    arg: {
      name: 'Argument accuracy',
      unit: 'score',
      better: 'higher',
    },
    reply: {
      name: 'Response quality',
      unit: 'score',
      better: 'higher',
    },
    natural: {
      name: 'Naturalness',
      unit: 'score',
      better: 'higher',
    },
    followup: {
      name: 'Follow-up answer rate',
      unit: '%',
      better: 'higher',
    },
    latency: {
      name: 'Median follow-up latency',
      unit: 'seconds',
      better: 'lower',
    },
    humanOverall: {
      name: 'Listening study · overall',
      unit: 'score',
      better: 'higher',
      note: 'Six listeners evaluated 20 shared episodes. Each episode had three ratings per system on a 1–5 scale.',
    },
    humanReply: {
      name: 'Listening study · response quality',
      unit: 'score',
      better: 'higher',
      note: 'Six listeners evaluated 20 shared episodes. Each episode had three ratings per system on a 1–5 scale.',
    },
    humanNatural: {
      name: 'Listening study · naturalness',
      unit: 'score',
      better: 'higher',
      note: 'Six listeners evaluated 20 shared episodes. Each episode had three ratings per system on a 1–5 scale.',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, 'd21c74b7678aa523d982330ee3b9b8ce836d6b5430df5552ad929f8c39a01448', rows);
  },
};
export default board;
