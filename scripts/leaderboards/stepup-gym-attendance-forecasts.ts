// Milkman et al., Figure 1a. The 54 conditions include one placebo.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { archiveStats, prediction, report, terms } from '../lib/boards/pub-megastudies.ts';

const experiment = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8822539/';
const board: Leaderboard = {
  benchmark: 'stepup-gym-attendance-forecasts', static: 'paper', url: report + '#Fig2', feed: report, terms,
  headline: 'Figure 2 reports the correlation between predicted and observed effects on weekly gym visits across 53 programs, adjusted for effect-size uncertainty.',
  stats: {
    ...archiveStats,
    raw: { name: 'Raw Pearson correlation', unit: 'score', better: 'higher' },
    programs: { name: 'Programs forecast', unit: 'count' },
  },
  async fetch() {
    const original = text(await fetchText(experiment));
    if (!original.includes('StepUp Program') || !original.includes('Compared with the placebo control condition, 45% of the 53 experimental conditions') ||
        !original.includes('predicting weekly gym visits during our four-week intervention')) throw new Error('Changed StepUp outcome or comparison');
    return [await prediction('Milkman2021')];
  },
};
export default board;
