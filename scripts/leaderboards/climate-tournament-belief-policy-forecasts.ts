// Ashokkumar et al., Nature 10.1038/s41586-026-10742-x, Figure 2, Vlasceanu et al. 2024, Climate-related attitudes. The printed GPT-4 value is 0.62 after adjustment for effect-size uncertainty.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { forecastFigure, forecastStats } from '../lib/boards/doi-forecast-figure.ts';

const feed = 'https://www.nature.com/articles/s41586-026-10742-x';

export default {
  benchmark: 'climate-tournament-belief-policy-forecasts',
  url: 'https://www.nature.com/articles/s41586-026-10742-x#Fig2',
  feed,
  host: 'Ashokkumar et al.',
  static: 'paper',
  terms: 'Nature publishes Figure 2, its source data and the supplementary study table under the article terms.',
  headline: 'The authors report the adjusted correlation across climate beliefs and policy support. They summarize the two outcome correlations by their median across 11 interventions.',
  stats: forecastStats,
  async fetch() {
    return checked(await forecastFigure(feed, {
      setting: 'Belief and policy support, effect-size uncertainty adjustment',
      score: 0.62, low: 0.215, high: 1,
      metrics: { raw: 0.4725385602062129, treatments: 11, effects: 22, archiveSubjects: 6735 },
    }));
  },
} satisfies Leaderboard;
