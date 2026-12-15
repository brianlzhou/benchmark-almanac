// Ashokkumar et al., Nature 10.1038/s41586-026-10742-x, Figure 2, DellaVigna and Linos 2022, Various behavioural outcomes. The printed GPT-4 value is 0.31 after adjustment for effect-size uncertainty.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { forecastFigure, forecastStats } from '../lib/boards/doi-forecast-figure.ts';

const feed = 'https://www.nature.com/articles/s41586-026-10742-x';

export default {
  benchmark: 'rcts-to-scale-nudge-forecasts',
  url: 'https://www.nature.com/articles/s41586-026-10742-x#Fig2',
  feed,
  host: 'Ashokkumar et al.',
  static: 'paper',
  terms: 'Nature publishes Figure 2, its source data and the supplementary study table under the article terms.',
  headline: 'The score is the correlation between forecast and observed changes in participation or compliance across 14 nudge experiments, adjusted for effect-size uncertainty.',
  stats: forecastStats,
  async fetch() {
    return checked(await forecastFigure(feed, {
      setting: 'Nudge effects across 14 experiments, effect-size uncertainty adjustment',
      score: 0.31, low: -0.24, high: 0.71,
      metrics: { raw: 0.2711271406199791, treatments: 14, effects: 14, archiveSubjects: 960472 },
    }));
  },
} satisfies Leaderboard;
