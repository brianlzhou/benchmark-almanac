// Ashokkumar et al., Nature (2026), Figure 2 and the linked Source Data workbook.
// The dots have printed adjusted values. Only the workbook labels the raw correlations and interval limits.
import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { text } from '../html.ts';
import { chartRows } from './transcribed-chart.ts';

const image = 'https://media.springernature.com/m312/springer-static/image/art%3A10.1038%2Fs41586-026-10742-x/MediaObjects/41586_2026_10742_Fig2_HTML.png';
const digest = 'ab90b97ddfd9a6566970649289ffe8faad586041c87236d1a39e378d396de843';

export const forecastStats: Record<string, BoardStat> = {
  raw: { name: 'Raw correlation before adjustment', unit: 'score', better: 'higher' },
  treatments: { name: 'Treatments', unit: 'count' },
  effects: { name: 'Effects forecast', unit: 'count' },
  archiveSubjects: { name: 'Participants in the forecast study table', unit: 'count' },
};

export async function forecastFigure(
  feed: string,
  result: Pick<LeaderboardRow, 'score' | 'setting' | 'low' | 'high' | 'metrics'>,
): Promise<LeaderboardRow[]> {
  const page = await fetchText(feed);
  const content = text(page);
  if (!page.includes(image.slice('https:'.length)) || !page.includes('41586_2026_10742_MOESM5_ESM.xlsx') ||
      !page.includes('41586_2026_10742_MOESM1_ESM.pdf') || !content.includes('Predictions derived from GPT-4') ||
      !content.includes('secondary archive of 15 megastudies') ||
      !content.includes('Correlations of predicted treatment effects with original treatment effects in megastudies')) {
    throw new Error('The forecast study or the supporting data for Figure 2 changed');
  }
  return chartRows(image, digest, [{
    model: 'GPT-4 (snapshot unspecified)', submitter: 'Ashokkumar et al.', link: feed + '#Fig2', ...result,
  }]);
}
