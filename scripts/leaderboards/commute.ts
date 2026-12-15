import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 7, Tables 3 and 4, Multimodal Machine Translation rows, last column (CoMMuTE Accuracy). PDF p. 15 Table 9, VGAMT column for generation.
const rows: PaperComponents[] = [
  {
    model: 'Graph-MMT',
    metrics: { fr: 50.2, de: 49.1, cs: 49.2, frSpread: 3.5, deSpread: 1.5, csSpread: 1.8 },
    trials: 3,
    setting: 'Multimodal translation, retrained baseline',
  },
  {
    model: 'Gated Fusion',
    metrics: { fr: 50.0, de: 49.7, cs: 51.0, frSpread: 0.8, deSpread: 0.6, csSpread: 1.9 },
    trials: 3,
    setting: 'Multimodal translation, retrained baseline',
  },
  {
    model: 'VTLM + MMT',
    metrics: { fr: 50.1, de: 50.0, cs: 50.0, frSpread: 0.3, deSpread: 0.2, csSpread: 0.3 },
    trials: 3,
    setting: 'Multimodal translation, retrained baseline',
  },
  {
    model: 'VGAMT',
    metrics: {
      fr: 67.1,
      de: 59,
      cs: 55.6,
      frSpread: 0.7,
      deSpread: 0.5,
      csSpread: 0.8,
      frBLEU: 32.2,
      frBLEUSpread: 1.7,
      frCOMET: 0.362,
      frCOMETSpread: 0.048,
      frMETEOR: 48.5,
      frMETEORSpread: 2.1,
      deBLEU: 29.3,
      deBLEUSpread: 0.6,
      deCOMET: 0.184,
      deCOMETSpread: 0.024,
      deMETEOR: 43.0,
      deMETEORSpread: 0.8,
      csBLEU: 20.8,
      csBLEUSpread: 0.9,
      csCOMET: 0.525,
      csCOMETSpread: 0.024,
      csMETEOR: 23.4,
      csMETEORSpread: 0.8,
    },
    trials: 3,
    setting: 'Multimodal translation, MMT + VMLM',
  },
];

const board: Leaderboard = {
  benchmark: 'commute',
  url: 'https://arxiv.org/abs/2212.10140',
  feed: 'https://arxiv.org/pdf/2212.10140',
  terms: 'Results from arXiv:2212.10140.',
  static: 'paper',
  headline:
    'The score averages contrastive accuracy equally across French, German and Czech translations from English, using each language pair’s three-run mean.',
  parts: {
    fr: { name: 'English to French', unit: '%', better: 'higher', group: 'Language pair' },
    de: { name: 'English to German', unit: '%', better: 'higher', group: 'Language pair' },
    cs: { name: 'English to Czech', unit: '%', better: 'higher', group: 'Language pair' },
  },
  stats: {
    frSpread: {
      name: 'English to French ±',
      unit: '%',
      note: 'The paper prints this spread beside the mean of three runs without specifying an interval type.',
    },
    deSpread: {
      name: 'English to German ±',
      unit: '%',
      note: 'The paper prints this spread beside the mean of three runs without specifying an interval type.',
    },
    csSpread: {
      name: 'English to Czech ±',
      unit: '%',
      note: 'The paper prints this spread beside the mean of three runs without specifying an interval type.',
    },
    frBLEU: {
      name: 'English to French · BLEU',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    frBLEUSpread: {
      name: 'English to French · BLEU ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    frCOMET: {
      name: 'English to French · COMET',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    frCOMETSpread: {
      name: 'English to French · COMET ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    frMETEOR: {
      name: 'English to French · METEOR',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    frMETEORSpread: {
      name: 'English to French · METEOR ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    deBLEU: {
      name: 'English to German · BLEU',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    deBLEUSpread: {
      name: 'English to German · BLEU ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    deCOMET: {
      name: 'English to German · COMET',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    deCOMETSpread: {
      name: 'English to German · COMET ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    deMETEOR: {
      name: 'English to German · METEOR',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    deMETEORSpread: {
      name: 'English to German · METEOR ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    csBLEU: {
      name: 'English to Czech · BLEU',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    csBLEUSpread: {
      name: 'English to Czech · BLEU ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    csCOMET: {
      name: 'English to Czech · COMET',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    csCOMETSpread: {
      name: 'English to Czech · COMET ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
    csMETEOR: {
      name: 'English to Czech · METEOR',
      unit: 'score',
      better: 'higher',
      note: 'Table 9 reports generation separately from contrastive evaluation.',
    },
    csMETEORSpread: {
      name: 'English to Czech · METEOR ±',
      unit: 'score',
      note: 'The source reports this spread without specifying an interval type.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '31e4c8bc9f5f41213f66d13bdf5dbde62446fafa9773e731d52b4bfe6de42c1f',
      completePaperScores(rows, { kind: 'mean', keys: ['fr', 'de', 'cs'] }),
    );
  },
};
export default board;
