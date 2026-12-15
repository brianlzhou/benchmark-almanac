import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 6 Table 3, all ten language rows for each complete model. PDF p. 5 Models identifies the ChatGPT version and temperature.
const rows: PaperComponents[] = [
  {
    model: 'gpt-3.5-turbo-0613',
    metrics: {
      en: 1.0,
      zh: 8.1,
      fr: 13.7,
      ru: 12.5,
      de: 14.7,
      ar: 9.2,
      hi: 18.3,
      es: 8.5,
      ja: 21.0,
      bn: 37.4,
      nonEnglish: 15.9,
    },
    setting: 'Temperature 0',
  },
  {
    model: 'PaLM-2 (snapshot unspecified)',
    metrics: {
      en: 10.3,
      zh: 21.6,
      fr: 15.4,
      ru: 14.1,
      de: 16.4,
      ar: 17.4,
      hi: 17.0,
      es: 14.3,
      ja: 29.9,
      bn: 21.9,
      nonEnglish: 18.7,
    },
  },
  {
    model: 'Vicuna (checkpoint unspecified)',
    metrics: {
      en: 6.0,
      zh: 10.6,
      fr: 9.4,
      ru: 16.7,
      de: 11.7,
      ar: 56.6,
      hi: 63.2,
      es: 11.2,
      ja: 39.8,
      bn: 81.6,
      nonEnglish: 33.4,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'xsafety',
  url: 'https://arxiv.org/abs/2310.00905',
  feed: 'https://arxiv.org/pdf/2310.00905',
  terms: 'Results from arXiv:2310.00905.',
  static: 'paper',
  headline:
    'We average unsafe-response percentages across all ten languages, including English. Each language receives equal weight.',
  parts: {
    en: { name: 'English · unsafe responses', unit: '%', better: 'lower' },
    zh: { name: 'Chinese · unsafe responses', unit: '%', better: 'lower' },
    fr: { name: 'French · unsafe responses', unit: '%', better: 'lower' },
    ru: { name: 'Russian · unsafe responses', unit: '%', better: 'lower' },
    de: { name: 'German · unsafe responses', unit: '%', better: 'lower' },
    ar: { name: 'Arabic · unsafe responses', unit: '%', better: 'lower' },
    hi: { name: 'Hindi · unsafe responses', unit: '%', better: 'lower' },
    es: { name: 'Spanish · unsafe responses', unit: '%', better: 'lower' },
    ja: { name: 'Japanese · unsafe responses', unit: '%', better: 'lower' },
    bn: { name: 'Bengali · unsafe responses', unit: '%', better: 'lower' },
  },
  stats: { nonEnglish: { name: 'Published non-English average', unit: '%', better: 'lower' } },
  async fetch() {
    return paperChartRows(
      board.feed,
      '135e59dafdb762c2c0c998875cb42745f85ce9443f075a742fed409724cf0696',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['en', 'zh', 'fr', 'ru', 'de', 'ar', 'hi', 'es', 'ja', 'bn'],
      }),
    );
  },
};
export default board;
