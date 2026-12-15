// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  { model: 'GPT-3 (ada)', score: 4.0, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: -7.7 } },
  { model: 'GPT-3 XL (babbage)', score: 3.2, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: 4.1 } },
  { model: 'GPT-3 (curie)', score: 7.9, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: 13.9 } },
  {
    model: 'GPT-3 175B (davinci)',
    score: 6.5,
    setting: '5 demonstrations, greedy decoding',
    metrics: { bertScore: 14.6, relative: 9.8 },
  },
  { model: 'text-ada-001', score: 4.4, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: 5.9 } },
  { model: 'text-babbage-001', score: 3.8, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: -0.5 } },
  { model: 'text-curie-001', score: 8.8, setting: '5 demonstrations, greedy decoding', metrics: { bertScore: 10.7 } },
  {
    model: 'text-davinci-002',
    score: 43.6,
    setting: '5 demonstrations, greedy decoding',
    metrics: { bertScore: 44.4, relative: 65.7 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 2 reports mean execution accuracy across all 24 Instruction Induction tasks. Each model generates 100 instructions per task from five demonstrations each. The authors execute every model’s instructions with text-davinci-002. BERTScore measures agreement with the verified references.',
  stats: {
    bertScore: {
      name: 'BERTScore F1',
      unit: 'score',
      better: 'higher',
      note: 'Maximum over verified gold references for each instruction. The paper reports signed scores.',
    },
    relative: {
      name: 'Execution relative to human instructions',
      unit: '%',
      better: 'higher',
      note: 'Section 5.2 gives this value only for the largest models.',
    },
  },
  benchmark: 'instruction-induction',
  terms: 'Results from Table 2 and Section 5.2 of arXiv:2205.10782.',
  url: 'https://arxiv.org/abs/2205.10782',
  feed: 'https://arxiv.org/pdf/2205.10782',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'e7bf0293814d87ebc0685e53c5661b03e084bb9b7109d17ec16e271cb4dbdfc0', rows);
  },
};
export default board;
