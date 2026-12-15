// J. Imaging 11, 273, Table 13 (jimaging-11-00273-t013), model accuracy on BanglaSER. Table 9 confirms the four values.
import type { Leaderboard } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12387467/';

export default {
  benchmark: 'banglaser',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12387467/#jimaging-11-00273-t013',
  feed,
  host: 'Bangla Speech Emotion Recognition authors',
  static: 'paper',
  terms: 'The authors publish the article under CC BY 4.0 through the Journal of Imaging.',
  headline: 'The authors report five-class accuracy on the BanglaSER test split of 294 recordings. Their ensemble combines the three classifiers by soft voting.',
  parts: {
    angry: 'Angry',
    happy: 'Happy',
    neutral: 'Neutral',
    sad: 'Sad',
    surprise: 'Surprise',
  },
  stats: {
    train: { name: 'Training recordings', unit: 'count' },
    test: { name: 'Test recordings', unit: 'count' },
    rounded: { name: 'Rounded accuracy in Table 15', unit: '%', better: 'higher' },
    angry_precision: { name: 'Angry precision', unit: '%', better: 'higher' },
    angry_recall: { name: 'Angry recall', unit: '%', better: 'higher' },
    angry_f1: { name: 'Angry F1', unit: '%', better: 'higher' },
    happy_precision: { name: 'Happy precision', unit: '%', better: 'higher' },
    happy_recall: { name: 'Happy recall', unit: '%', better: 'higher' },
    happy_f1: { name: 'Happy F1', unit: '%', better: 'higher' },
    neutral_precision: { name: 'Neutral precision', unit: '%', better: 'higher' },
    neutral_recall: { name: 'Neutral recall', unit: '%', better: 'higher' },
    neutral_f1: { name: 'Neutral F1', unit: '%', better: 'higher' },
    sad_precision: { name: 'Sad precision', unit: '%', better: 'higher' },
    sad_recall: { name: 'Sad recall', unit: '%', better: 'higher' },
    sad_f1: { name: 'Sad F1', unit: '%', better: 'higher' },
    surprise_precision: { name: 'Surprise precision', unit: '%', better: 'higher' },
    surprise_recall: { name: 'Surprise recall', unit: '%', better: 'higher' },
    surprise_f1: { name: 'Surprise F1', unit: '%', better: 'higher' },
    macro_precision: { name: 'Macro average precision', unit: '%', better: 'higher' },
    macro_recall: { name: 'Macro average recall', unit: '%', better: 'higher' },
    macro_f1: { name: 'Macro average F1', unit: '%', better: 'higher' },
    weighted_precision: { name: 'Weighted average precision', unit: '%', better: 'higher' },
    weighted_recall: { name: 'Weighted average recall', unit: '%', better: 'higher' },
    weighted_f1: { name: 'Weighted average F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const grids = tables(await fetchText(feed)).map(grid);
    const split = reviewedTable(grids, '03d801b4dd088284f7fb')[2];
    const t = reviewedTable(grids, 'ed0682df5b82ddb92793');
    const comparison = reviewedTable(grids, 'ba368b116ce31b79e0cd')[2];
    const accuracy = reviewedTable(grids, '552029b20b218aa8739c');
    const report = reviewedTable(grids, 'ba3383b01eadc019ea07');
    return checked(t.slice(1).map(([name, value], i) => {
      const score = numberIn(value);
      if (score !== numberIn(comparison[i + 1])) throw new Error('BanglaSER accuracy tables disagree');
      const metrics: Record<string, number> = { train: numberIn(split[3]), test: numberIn(split[4]) };
      if (name === 'Ensemble Learning') {
        ['angry', 'happy', 'neutral', 'sad', 'surprise', 'macro', 'weighted'].forEach((key, j) => {
          if (j < 5) metrics[key] = numberIn(accuracy[j + 1][1]);
          const [, precision, recall, f1] = report[j + 1];
          metrics[key + '_precision'] = numberIn(precision);
          metrics[key + '_recall'] = numberIn(recall);
          metrics[key + '_f1'] = numberIn(f1);
        });
        metrics.rounded = numberIn(report[8][0].split('=')[1]);
      }
      return {
        model: name === 'Ensemble Learning' ? 'Soft voting ensemble of 1D CNN, 1D CNN LSTM and 1D CNN BiLSTM' : name,
        setting: 'Five emotions, 80/20 split', score, metrics,
      };
    }), 4);
  },
} satisfies Leaderboard;
