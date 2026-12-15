// Ashokkumar et al., Nature 10.1038/s41586-026-10742-x, Figure 2, DellaVigna and Pope 2018, Typing task effort. The printed GPT-4 value is 0.70 after adjustment for effect-size uncertainty.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { forecastFigure, forecastStats } from '../lib/boards/doi-forecast-figure.ts';

const feed = 'https://www.nature.com/articles/s41586-026-10742-x';

export default {
  benchmark: 'dellavigna-pope-real-effort-forecasts',
  url: 'https://www.nature.com/articles/s41586-026-10742-x#Fig2',
  feed,
  host: 'Ashokkumar et al.',
  static: 'paper',
  terms: 'Nature publishes Figure 2, its source data and the supplementary study table under the article terms.',
  headline: 'The score is the correlation between forecast and observed effort across 15 incentives, adjusted for uncertainty in the observed effects.',
  stats: forecastStats,
  async fetch() {
    return checked(await forecastFigure(feed, {
      setting: 'Typing task effort, effect-size uncertainty adjustment',
      score: 0.70, low: 0.31, high: 0.88,
      metrics: { raw: 0.6912827524694458, treatments: 15, effects: 15, archiveSubjects: 9321 },
    }));
  },
} satisfies Leaderboard;
