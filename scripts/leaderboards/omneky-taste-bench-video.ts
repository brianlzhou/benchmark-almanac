import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://www.omneky.com/tastebench/model-evals/video';
const publishers = new Map([
  ['Muse Video 2', 'Meta'], ['Seedance 2.5', 'ByteDance'], ['Kling 4.0', 'Kuaishou'],
  ['MiniMax H3', 'MiniMax'], ['Wan 3.0', 'Alibaba'], ['Grok Imagine Video 1.5', 'xAI'],
  ['Gemini Omni 1.2 Flash', 'Google'], ['Seedance 2.0', 'ByteDance'], ['Happy Horse 1.1', 'Alibaba'],
]);

// The visible desktop table and the separate mobile cards repeat the same comparisons.
// Some briefs could not run. Multiplying the rounded rates by 34 cannot recover counts.
export function readOmnekyVideo(html: string): LeaderboardRow[] {
  const page = text(html);
  if (!page.includes('Published December 21, 2026') || !page.includes('293 Videos generated') ||
      !page.includes('856 Blind judge reviews') || !page.includes('34 briefs in this view') || !page.includes('Three judges, two labs') ||
      !page.includes('One take per model per brief, with no retries') ||
      !page.includes('passes every check and most judges would run it as-is') ||
      !page.includes('quality scores from 1 (broken) to 10 (agency-grade)')) {
    throw new Error('Omneky video evaluation protocol changed');
  }
  const ranks = tables(html).filter(t => t[0]?.map(cell => cell.text).join('|') === '#|Model|Ready to run|Ad score|Show details');
  if (ranks.length !== 1 || ranks[0].length !== publishers.size + 1) throw new Error('Omneky video coverage changed');
  const seen = new Set<string>();
  let previous = 100;
  return ranks[0].slice(1).map((row, i) => {
    if (row.length !== 5 || row[0].text !== String(i + 1)) throw new Error('Omneky video ranking changed');
    const entry = [...publishers].find(([name, maker]) => row[1].text === name + ' ' + maker);
    if (!entry || seen.has(entry[0])) throw new Error('Unknown or duplicate Omneky video model');
    const [model] = entry;
    seen.add(model);
    const rate = row[2].text.match(/^(\d+(?:\.\d+)?)%$/);
    const ad = row[3].text.match(/^\d+(?:\.\d+)?$/);
    if (!rate || !ad || Number(rate[1]) > previous || Number(ad[0]) < 1 || Number(ad[0]) > 10)
      throw new Error('Invalid Omneky video percentage, score or order');
    previous = Number(rate[1]);
    return { model, score: previous, harness: 'Omneky', setting: 'All 34 briefs, one take',
      metrics: { adScore: Number(ad[0]) }, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: 'omneky-taste-bench-video',
  url: feed + '#leaderboard', feed,
  terms: 'Omneky publishes the aggregate comparison on its public page. The reader uses no API, studio or video assets. https://www.omneky.com/terms',
  headline: 'Omneky published 293 videos and 856 blind reviews on December 21, 2026. Videos must pass every check and win majority approval from three AI judges.',
  harnesses: 'system',
  stats: { adScore: { name: 'Ad score', unit: 'score', better: 'higher', note: 'Omneky reports quality on a scale from 1 to 10.' } },
  async fetch() { return readOmnekyVideo(await fetchText(feed)); },
};
export default board;
