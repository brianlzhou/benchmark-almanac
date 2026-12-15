// Ashokkumar et al., Nature (2026), Figure 2. The figure prints the adjusted
// correlations. Its source data (MOESM5, sheet1, r, estimate, conf.low and
// conf.high) give the raw values and limits. Supplementary Information §5
// identifies the GPT-4 predictions and counts. Keep each study separate.
import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { text } from '../html.ts';
import { fetchText } from '../util.ts';
import { chartRows } from './transcribed-chart.ts';

export const report = 'https://www.nature.com/articles/s41586-026-10742-x';
export const terms = 'Ashokkumar et al., Nature 656, 115–122 (2026), Figure 2 and source data. The publisher’s article terms apply.';
const image = 'https://media.springernature.com/m312/springer-static/image/art%3A10.1038%2Fs41586-026-10742-x/MediaObjects/41586_2026_10742_Fig2_HTML.png';
const hash = 'ab90b97ddfd9a6566970649289ffe8faad586041c87236d1a39e378d396de843';
export const archiveStats: Record<string, BoardStat> = {
  archiveSubjects: { name: 'Participants in the forecast study table', unit: 'count',
    note: 'Number of subjects listed for this experiment in Supplementary Information, section 5.' },
};

export async function prediction(study: 'Milkman2021' | 'Zickfeld'): Promise<LeaderboardRow> {
  const article = await fetchText(report);
  const prose = text(article);
  if (!article.includes('41586_2026_10742_Fig2_HTML.png') || !article.includes('41586_2026_10742_MOESM5_ESM.xlsx') ||
      !article.includes('41586_2026_10742_MOESM1_ESM.pdf') || !prose.includes('Predictions derived from GPT-4') ||
      !prose.includes('secondary archive of 15 megastudies') ||
      !prose.includes('Correlations of predicted treatment effects with original treatment effects in megastudies')) {
    throw new Error('Expected Ashokkumar et al. secondary archive and Figure 2');
  }
  const common = { model: 'GPT-4 (snapshot unspecified)', submitter: 'Ashokkumar et al.', link: report + '#Fig2' };
  // Match each headline to its own benchmark. StepUp uses the adjusted figure
  // label. MegaOath uses raw r to match the original forecasting protocol.
  const [row] = await chartRows(image, hash, [study === 'Milkman2021' ? {
    ...common, setting: 'StepUp, 53 four-week programs versus placebo, effect-size uncertainty adjustment',
    score: 0.15, low: -0.06, high: 0.36, metrics: { raw: 0.04939929377682982, programs: 53, archiveSubjects: 57790 },
  } : {
    ...common, setting: 'Ashokkumar et al., tax compliance, all 21 oath effects, raw correlation',
    score: 0.3588684684868345, metrics: { adjusted: 0.42, adjustedLow: -0.08, adjustedHigh: 0.75, oaths: 21, archiveSubjects: 20553 },
  }]);
  return row;
}
