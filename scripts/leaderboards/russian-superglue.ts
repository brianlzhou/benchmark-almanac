// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'RuBERT',
    score: 0.546,
    setting: 'Original 2020 evaluation',
    metrics: {
      lidirus: 0.186,
      rcbF: 0.432,
      rcbAcc: 0.468,
      parus: 0.61,
      musercF: 0.656,
      musercEm: 0.256,
      terra: 0.639,
      russe: 0.894,
      rwsd: 0.675,
      danet: 0.749,
      rucosF: 0.255,
      rucosEm: 0.251,
    },
  },
  {
    model: 'MultiBERT',
    score: 0.542,
    setting: 'Original 2020 evaluation',
    metrics: {
      lidirus: 0.157,
      rcbF: 0.383,
      rcbAcc: 0.429,
      parus: 0.588,
      musercF: 0.626,
      musercEm: 0.253,
      terra: 0.62,
      russe: 0.84,
      rwsd: 0.675,
      danet: 0.79,
      rucosF: 0.371,
      rucosEm: 0.367,
    },
  },
  {
    model: 'TF-IDF',
    score: 0.461,
    setting: 'Original 2020 evaluation',
    metrics: {
      lidirus: 0.059,
      rcbReported: 0.45,
      parus: 0.48,
      musercF: 0.589,
      musercEm: 0.244,
      terra: 0.47,
      russe: 0.66,
      rwsd: 0.66,
      danet: 0.68,
      rucosF: 0.256,
      rucosEm: 0.251,
    },
  },
];
const board: Leaderboard = {
  headline: 'The Average row in Table 2 gives the original 2020 Russian SuperGLUE score across nine tasks on a 0 to 1 scale.',
  parts: {
    lidirus: { name: 'LiDiRus MCC', unit: 'score', better: 'higher' },
    rcbF: { name: 'RCB F1', unit: 'score', better: 'higher' },
    rcbAcc: { name: 'RCB accuracy', unit: 'score', better: 'higher' },
    rcbReported: {
      name: 'RCB (single reported value)',
      unit: 'score',
      better: 'higher',
      note: 'The paper lists one number for the TF-IDF baseline under the joint F1 and accuracy heading.',
    },
    parus: { name: 'PARus accuracy', unit: 'score', better: 'higher' },
    musercF: { name: 'MuSeRC F1', unit: 'score', better: 'higher' },
    musercEm: { name: 'MuSeRC exact match', unit: 'score', better: 'higher' },
    terra: { name: 'TERRa accuracy', unit: 'score', better: 'higher' },
    russe: { name: 'RUSSE accuracy', unit: 'score', better: 'higher' },
    rwsd: { name: 'RWSD accuracy', unit: 'score', better: 'higher' },
    danet: { name: 'DaNetQA accuracy', unit: 'score', better: 'higher' },
    rucosF: { name: 'RuCoS F1', unit: 'score', better: 'higher' },
    rucosEm: { name: 'RuCoS exact match', unit: 'score', better: 'higher' },
  },
  benchmark: 'russian-superglue',
  terms: 'Results from Table 2 (p. 6) of arXiv:2010.15925.',
  url: 'https://arxiv.org/abs/2010.15925',
  feed: 'https://arxiv.org/pdf/2010.15925',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'c961ba3ca6398b6e04a839ea5d436d9ce9c161f351852edf81fffc93e3bbc84c', rows);
  },
};
export default board;
