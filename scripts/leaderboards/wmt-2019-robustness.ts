import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// WMT 2019 robustness results, official Tables 2 and 3, the constrained NaverLabs submission.
const rows: PaperComponents[] = [
  {
    model: 'Naver Labs Europe WMT19 robustness primary submission',
    setting: 'Constrained · directional ensembles',
    metrics: {
      enfr: 41.39,
      enfrHuman: 75.5,
      enfrRank: 1,
      enfrHumanRank: 1,
      fren: 47.93,
      frenHuman: 85.3,
      frenRank: 1,
      frenHumanRank: 1,
      enja: 17.73,
      enjaHuman: 63.9,
      enjaRank: 1,
      enjaHumanRank: 2,
      jaen: 16.41,
      jaenHuman: 74.1,
      jaenRank: 1,
      jaenHumanRank: 1,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'wmt-2019-robustness',
  url: 'https://aclanthology.org/W19-5303/',
  feed: 'https://aclanthology.org/W19-5303.pdf',
  terms: 'The authors publish these results in the ACL Anthology.',
  static: 'paper',
  headline:
    'We average the official cased BLEU scores for the four directions. Naver Labs Europe used separate ensembles for each direction.',
  harnesses: 'system',
  parts: {
    enfr: { name: 'English to French', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    fren: { name: 'French to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    enja: { name: 'English to Japanese', unit: 'score', better: 'higher', group: 'Cased BLEU' },
    jaen: { name: 'Japanese to English', unit: 'score', better: 'higher', group: 'Cased BLEU' },
  },
  stats: {
    enfrHuman: { name: 'English to French · Human judgment', unit: 'score', better: 'higher' },
    enfrRank: { name: 'English to French · BLEU rank', unit: 'count', better: 'lower' },
    enfrHumanRank: { name: 'English to French · Human rank', unit: 'count', better: 'lower' },
    frenHuman: { name: 'French to English · Human judgment', unit: 'score', better: 'higher' },
    frenRank: { name: 'French to English · BLEU rank', unit: 'count', better: 'lower' },
    frenHumanRank: { name: 'French to English · Human rank', unit: 'count', better: 'lower' },
    enjaHuman: { name: 'English to Japanese · Human judgment', unit: 'score', better: 'higher' },
    enjaRank: { name: 'English to Japanese · BLEU rank', unit: 'count', better: 'lower' },
    enjaHumanRank: { name: 'English to Japanese · Human rank', unit: 'count', better: 'lower' },
    jaenHuman: { name: 'Japanese to English · Human judgment', unit: 'score', better: 'higher' },
    jaenRank: { name: 'Japanese to English · BLEU rank', unit: 'count', better: 'lower' },
    jaenHumanRank: { name: 'Japanese to English · Human rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'ab43c4eac3b1f813a9ccb07612f62f521fb32d8befec5e1a5a8fdbdb1ed96f51',
      completePaperScores(rows, { kind: 'mean', keys: ['enfr', 'fren', 'enja', 'jaen'] }),
    );
  },
};
export default board;
