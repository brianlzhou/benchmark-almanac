// volethanhbinh/ml-uit-vsfc, main_uit_vsfc_pipeline.ipynb cell 18, outputs[1].data["text/html"], Test table sorted by Macro F1. Cells 11, 14 and 16 give seven detailed test reports.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchJson } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://raw.githubusercontent.com/volethanhbinh/ml-uit-vsfc/HEAD/notebooks/main_uit_vsfc_pipeline.ipynb';

export default {
  benchmark: 'uit-vsfc',
  url: 'https://github.com/volethanhbinh/ml-uit-vsfc/blob/HEAD/notebooks/main_uit_vsfc_pipeline.ipynb',
  feed,
  host: 'volethanhbinh and truongnh112',
  static: 'paper',
  terms: 'Two public evaluation repositories include saved test outputs in their notebooks. The importer reads only stored data.',
  headline: 'The score is macro F1 across the three sentiment labels on all 3,166 UIT-VSFC test examples. Each row identifies the classifier and feature representation.',
  parts: {
    negative: 'Negative F1',
    neutral: 'Neutral F1',
    positive: 'Positive F1',
  },
  stats: {
    accuracy: { name: 'Test accuracy', unit: '%', better: 'higher' },
    precision: { name: 'Macro precision', unit: '%', better: 'higher' },
    recall: { name: 'Macro recall', unit: '%', better: 'higher' },
    weighted: { name: 'Weighted F1', unit: '%', better: 'higher' },
    validation: { name: 'Validation macro F1', unit: '%', better: 'higher' },
    train: { name: 'Training accuracy', unit: '%', better: 'higher' },
    test: { name: 'Test examples', unit: 'count' },
    negative_precision: { name: 'Negative precision', unit: '%', better: 'higher' },
    negative_recall: { name: 'Negative recall', unit: '%', better: 'higher' },
    negative_support: { name: 'Negative examples', unit: 'count' },
    neutral_precision: { name: 'Neutral precision', unit: '%', better: 'higher' },
    neutral_recall: { name: 'Neutral recall', unit: '%', better: 'higher' },
    neutral_support: { name: 'Neutral examples', unit: 'count' },
    positive_precision: { name: 'Positive precision', unit: '%', better: 'higher' },
    positive_recall: { name: 'Positive recall', unit: '%', better: 'higher' },
    positive_support: { name: 'Positive examples', unit: 'count' },
    weighted_precision: { name: 'Weighted precision', unit: '%', better: 'higher' },
    weighted_recall: { name: 'Weighted recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    type Output = { data?: { 'text/html'?: string[] }, text?: string[] };
    type Notebook = { cells: { source: string[], outputs?: Output[] }[] };
    const original = await fetchJson<Notebook>(feed);
    const grids = original.cells.flatMap(c => (c.outputs ?? []).flatMap(o => tables((o.data?.['text/html'] ?? []).join('')).map(grid)));
    const full = reviewedTable(grids, 'f65785292c39ff9e99ba');
    const reports = original.cells.flatMap(c => (c.outputs ?? []).map(o => (o.text ?? []).join(''))).join('\n');
    const byName = new Map([...reports.matchAll(/=== \[Test\] (.+?) ===\n([\s\S]+?weighted avg[^\n]+)/g)].map(m => [m[1], m[2]]));
    if (byName.size !== 7) throw new Error('Missing UIT-VSFC class reports');
    const percent = (s: string) => Number((100 * numberIn(s)).toFixed(2));
    const rows: LeaderboardRow[] = full.slice(1).map(([, name, split, ...cells]) => {
      if (split !== 'Test') throw new Error('Expected a UIT-VSFC test row');
      const [accuracy, precision, recall, score, weighted, negative, neutral, positive, validation] = cells.slice(0, 9).map(percent);
      const metrics: Record<string, number> = { accuracy, precision, recall, weighted, negative, neutral, positive, validation, test: 3166 };
      const report = byName.get(name);
      if (report) {
        for (const [label, key] of [['Tiêu cực', 'negative'], ['Trung tính', 'neutral'], ['Tích cực', 'positive'], ['weighted avg', 'weighted']]) {
          const line = report.split('\n').map(s => s.trim()).find(s => s.startsWith(label + ' '));
          if (!line) throw new Error('Missing class ' + label);
          const [p, r, f1, support] = line.slice(label.length).trim().split(/\s+/);
          if (percent(f1) !== metrics[key]) throw new Error('UIT-VSFC report mismatch');
          metrics[key + '_precision'] = percent(p);
          metrics[key + '_recall'] = percent(r);
          if (key !== 'weighted') metrics[key + '_support'] = numberIn(support);
          else if (numberIn(support) !== metrics.test) throw new Error('Unexpected test split');
        }
      }
      const model = name.replace(/ \(cw=[^)]+\)$/, '').replace(' (.npy)', ' embeddings');
      const weighting = name.match(/\(cw=([^)]+)\)/)?.[1];
      const setting = weighting ? 'Class weights ' + weighting : 'Frozen PhoBERT embeddings';
      return { model, setting, score, metrics, submitter: 'volethanhbinh' };
    });

    const second = await fetchJson<Notebook>('https://raw.githubusercontent.com/truongnh112/UIT-VSFC-repo/HEAD/uitvsfc.ipynb');
    const source = (i: number) => second.cells[i].source.join('');
    if (!source(4).includes('UIT-VSFC/test/sentiments.txt') || !source(15).includes('CountVectorizer(ngram_range=(2, 2))') ||
        !source(42).includes('TfidfVectorizer(ngram_range=(2, 2))')) throw new Error('Unexpected UIT-VSFC bigram protocol');
    const methods = ['MultinomialNB', 'LogisticRegression', 'SVC'];
    for (const [j, index] of [26, 33, 39, 50, 56, 61].entries()) {
      const estimator = methods[j % 3];
      const training = source([24, 30, 37, 48, 53, 58][j]);
      const out = (second.cells[index].outputs ?? []).map(o => (o.text ?? []).join('')).join('');
      const result = out.match(/Score train: ([\d.]+)\s+accuracy: ([\d.]+)\s+f1_score: ([\d.]+)/);
      if (!result || !training.includes(estimator + '(') || !source(index).includes("average='macro')*100") ||
          !source(index).includes('accuracy_score(y_test,')) throw new Error('Missing macro F1 for ' + estimator);
      const setting = ['Word bigrams', 'Word bigrams, lbfgs, max_iter 10000', 'Word bigrams, RBF, gamma 0.001, C 1000'][j % 3];
      rows.push({
        model: (j < 3 ? 'BoW' : 'TF-IDF') + ' (2,2) + ' + estimator, setting, score: numberIn(result[3]),
        metrics: { accuracy: numberIn(result[2]), train: numberIn(result[1]) * 100, test: 3166 },
        submitter: 'truongnh112', link: 'https://github.com/truongnh112/UIT-VSFC-repo/blob/HEAD/uitvsfc.ipynb',
      });
    }
    return checked(rows, 30);
  },
} satisfies Leaderboard;
