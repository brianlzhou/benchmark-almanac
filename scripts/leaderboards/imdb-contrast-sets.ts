import { pdfText } from '../lib/boards/pdf-text.ts';
import type { Leaderboard } from './types.ts';

const feed = 'https://aclanthology.org/2020.findings-emnlp.117.pdf';

const board: Leaderboard = {
  benchmark: 'imdb-contrast-sets',
  static: 'paper',
  url: 'https://aclanthology.org/2020.findings-emnlp.117/',
  feed,
  terms: 'Gardner et al., Findings of EMNLP 2020, CC BY 4.0 per https://aclanthology.org/2020.findings-emnlp.117/.',
  headline:
    'Table 2 reports accuracy on all 488 expert edits. Consistency requires the correct answer on both versions of each review. The authors identify the model as BERT without naming a checkpoint.',
  stats: {
    original: { name: 'Original test accuracy', unit: '%', better: 'higher' },
    change: { name: 'Change in percentage points', unit: 'score', note: 'Accuracy on edited reviews minus original test accuracy.' },
    consistency: { name: 'Consistency', unit: '%', better: 'higher', note: 'Share of pairs with two correct predictions.' },
  },
  async fetch() {
    const paper = (await pdfText(feed)).replace(/\s+/g, ' ').replace(/[−–]/g, '-');
    const head = 'Dataset # Examples # Sets Model Original Test Contrast Consistency';
    const caption = 'Table 2: Models struggle on the contrast sets compared to the original test sets.';
    const blocks = paper.split(head);
    if (!paper.includes('Local Decision Boundaries via Contrast Sets') || blocks.length !== 2 || blocks[1].split(caption).length !== 2)
      throw new Error('IMDb contrast sets: Table 2 changed');
    const body = blocks[1].split(caption)[0];
    const rows = [...body.matchAll(/\bIMDb 488 488 BERT (\d+\.\d+) (\d+\.\d+) \((-?\d+\.\d+)\) (\d+\.\d+) MATRES\b/g)];
    if (rows.length !== 1 || body.split('IMDb').length !== 2)
      throw new Error('IMDb contrast sets: expected one BERT row covering 488 pairs');
    const [original, score, change, consistency] = rows[0].slice(1).map(Number);
    if ([original, score, consistency].some((v) => v < 0 || v > 100) ||
        Math.abs(score - original - change) > 0.11 || consistency > score)
      throw new Error('IMDb contrast sets: inconsistent percentages');
    return [{ model: 'BERT (Gardner et al., IMDb fine-tune)', score, metrics: { original, change, consistency } }];
  },
};

export default board;
