// IntervalQA measures calibration on fixed numerical questions in section 5, Table 3.
// Table 2 reports Autocast forecasts. Never use those rows for IntervalQA.
import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const URL = 'https://arxiv.org/html/2206.15474';
const header = 'Parameters|Point Estimate Distance|Conf. Interval Length|RMS Calibration Error';
// Microsoft lists these DeBERTa-v3 backbone sizes in the four model cards.
const models = new Map([
  ['22M', 'DeBERTa-v3-xsmall'],
  ['44M', 'DeBERTa-v3-small'],
  ['86M', 'DeBERTa-v3-base'],
  ['304M', 'DeBERTa-v3-large'],
]);
const board: Leaderboard = {
  benchmark: 'intervalqa',
  static: 'paper',
  url: URL + '#S5.T3',
  feed: URL,
  terms: 'The benchmark paper is available under the arXiv terms of use. https://arxiv.org/abs/2206.15474',
  headline: 'Table 3 reports root mean square calibration error across confidence levels from 50% to 95%. Lower values indicate better calibration.',
  stats: {
    pointEstimateDistance: {name: 'Point estimate distance', unit: 'score', better: 'lower', note: 'Median prediction error for the point estimate.'},
    intervalLength: {name: 'Confidence interval length', unit: 'score', note: 'Median interval length averaged across the confidence levels.'},
  },
  async fetch() {
    return parseIntervalQA(await paperHtml(URL));
  },
};

export function parseIntervalQA(html: string) {
  const sections = html.match(/<figure\b[^>]*\bid=["']S5\.T3["'][^>]*>[\s\S]*?<\/figure>/gi) ?? [];
  if (sections.length !== 1 || !text(sections[0]).includes('Table 3: Results for DeBERTa-v3 models')) {
    throw new Error('IntervalQA Table 3 caption changed');
  }
  const tables = paperTables(sections[0]).map(grid);
  if (tables.length !== 1 || tables[0].length !== 5 || tables[0][0]?.join('|') !== header) {
    throw new Error('IntervalQA Table 3 layout changed');
  }
  const rows = tables[0].slice(1).map(row => {
    const model = models.get(row[0]);
    if (!model || row.length !== 4) throw new Error('IntervalQA Table 3 model or row changed');
    const [pointEstimateDistance, intervalLength, score] = row.slice(1).map(numberCell);
    if (![pointEstimateDistance, intervalLength, score].every(v => Number.isFinite(v) && v >= 0) || score > 100) {
      throw new Error('IntervalQA Table 3 value outside range');
    }
    return {model, score, metrics: {pointEstimateDistance, intervalLength}};
  });
  return checked(rows, models.size);
}

export default board;
