// The authors superseded the paper scores. Check the updated main and detailed tables and their edition notice.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkChart } from '../lib/boards/transcribed-github-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'hi-VQA',
    setting: 'Updated Rad-ReStruct dataset',
    score: 30.2,
    metrics: {
      f1: 32,
      precision: 64.6,
      recall: 33.3,
      topicAccuracy: 33.7,
      topicF1: 64.3,
      topicPrecision: 81.1,
      topicRecall: 64.6,
      elementAccuracy: 31,
      elementF1: 71.6,
      elementPrecision: 85.3,
      elementRecall: 72,
      diseaseAccuracy: 48.1,
      diseaseF1: 73.6,
      diseasePrecision: 85.3,
      diseaseRecall: 72,
      signAccuracy: 71.9,
      signF1: 74.3,
      signPrecision: 93.1,
      signRecall: 74.5,
      regionAccuracy: 52.4,
      regionF1: 68.7,
      regionPrecision: 82.2,
      regionRecall: 69.6,
      objectAccuracy: 87.7,
      objectF1: 67.2,
      objectPrecision: 77.3,
      objectRecall: 67.6,
      attributeAccuracy: 30.2,
      attributeF1: 4.1,
      attributePrecision: 50,
      attributeRecall: 6.3,
    },
  },
];
const board: Leaderboard = {
  headline:
    'Table 3 reports whole-report accuracy for hi-VQA on the corrected Rad-ReStruct dataset. Table 4 breaks down performance by level and category.',
  parts: {
    topicAccuracy: { name: 'Topic Existence report accuracy', group: 'Level 1', unit: '%', better: 'higher' },
    elementAccuracy: { name: 'Element Existence (all) report accuracy', group: 'Level 2', unit: '%', better: 'higher' },
    diseaseAccuracy: { name: 'Diseases report accuracy', group: 'Level 2', unit: '%', better: 'higher' },
    signAccuracy: { name: 'Signs report accuracy', group: 'Level 2', unit: '%', better: 'higher' },
    regionAccuracy: { name: 'Abnormal body regions report accuracy', group: 'Level 2', unit: '%', better: 'higher' },
    objectAccuracy: { name: 'Objects report accuracy', group: 'Level 2', unit: '%', better: 'higher' },
    attributeAccuracy: { name: 'Attributes report accuracy', group: 'Level 3', unit: '%', better: 'higher' },
  },
  stats: {
    f1: { name: 'F1', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    topicF1: { name: 'Topic Existence F1', unit: '%', better: 'higher' },
    topicPrecision: { name: 'Topic Existence precision', unit: '%', better: 'higher' },
    topicRecall: { name: 'Topic Existence recall', unit: '%', better: 'higher' },
    elementF1: { name: 'Element Existence (all) F1', unit: '%', better: 'higher' },
    elementPrecision: { name: 'Element Existence (all) precision', unit: '%', better: 'higher' },
    elementRecall: { name: 'Element Existence (all) recall', unit: '%', better: 'higher' },
    diseaseF1: { name: 'Diseases F1', unit: '%', better: 'higher' },
    diseasePrecision: { name: 'Diseases precision', unit: '%', better: 'higher' },
    diseaseRecall: { name: 'Diseases recall', unit: '%', better: 'higher' },
    signF1: { name: 'Signs F1', unit: '%', better: 'higher' },
    signPrecision: { name: 'Signs precision', unit: '%', better: 'higher' },
    signRecall: { name: 'Signs recall', unit: '%', better: 'higher' },
    regionF1: { name: 'Abnormal body regions F1', unit: '%', better: 'higher' },
    regionPrecision: { name: 'Abnormal body regions precision', unit: '%', better: 'higher' },
    regionRecall: { name: 'Abnormal body regions recall', unit: '%', better: 'higher' },
    objectF1: { name: 'Objects F1', unit: '%', better: 'higher' },
    objectPrecision: { name: 'Objects precision', unit: '%', better: 'higher' },
    objectRecall: { name: 'Objects recall', unit: '%', better: 'higher' },
    attributeF1: { name: 'Attributes F1', unit: '%', better: 'higher' },
    attributePrecision: { name: 'Attributes precision', unit: '%', better: 'higher' },
    attributeRecall: { name: 'Attributes recall', unit: '%', better: 'higher' },
  },
  url: 'https://github.com/ChantalMP/Rad-ReStruct#updated-results',
  feed: 'https://raw.githubusercontent.com/ChantalMP/Rad-ReStruct/HEAD/figures/main_results.png',
  benchmark: 'rad-restruct',
  static: 'paper',
  terms:
    'The authors publish these corrected results in the Updated Results section of their Rad-ReStruct repository. The repository terms apply.',
  async fetch() {
    await checkChart(board.feed, '308d141adac98826cc09aed48953287aa0586e1231729ddba15e3a5fad393659');
    await checkChart(
      'https://raw.githubusercontent.com/ChantalMP/Rad-ReStruct/HEAD/figures/detailed_results.png',
      '090bbebf9d83382dc12ee1eed5f07a743a181bfcc89e1adabb27f7484c04e006',
    );
    await checkChart(
      'https://raw.githubusercontent.com/ChantalMP/Rad-ReStruct/HEAD/README.md',
      'd6800e9951a3ca7f6f7e0857ad22a133336f906a6f2bb1e829b494241bfe4e8e',
    );
    return rows.map((r) => ({ ...r, metrics: { ...r.metrics } }));
  },
};
export default board;
