import { jsLiteral } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const site = 'https://vasr-dataset.github.io/';
function accuracy(cell: unknown): number {
  if (typeof cell !== 'string' || !/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid VASR accuracy');
  return Number(cell);
}
const board: Leaderboard = {
  benchmark: 'vasr',
  // Opening /leaderboard directly returns 404. The site's Leaderboard link works after the app loads.
  url: site,
  feed: site,
  terms: 'Public leaderboard and published comparison of visual analogies from the VASR authors.',
  headline: 'The authors rank entries by accuracy on the full test with difficult distractors. They also report the same test with random distractors.',
  stats: { random: { name: 'Random distractors', unit: '%', better: 'higher', note: 'Accuracy with randomly selected alternatives.' } },
  async fetch() {
    const html = await fetchText(site, {}, 1);
    const sources = [...html.matchAll(/<script\s+src="(main\.[a-f0-9]+\.js)"/g)];
    if (sources.length !== 1) throw new Error('Expected a single VASR script');
    const script = await fetchText(site + sources[0][1], {}, 1);
    const marker = 'this.models=';
    const start = script.indexOf(marker + '[');
    if (start < 0 || script.lastIndexOf(marker + '[') !== start || !script.includes('["/leaderboard"]') || !script.includes('path:"leaderboard"') ||
        !script.includes('Number(t.Difficult_Distractors)-Number(e.Difficult_Distractors)')) throw new Error('VASR source or sorting changed');
    // The site publishes the data as a JavaScript literal. Never execute the application.
    const array = jsLiteral<Record<string, unknown>[]>(script, start + marker.length);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const item of array) {
      const model = item.name;
      if (Object.keys(item).sort().join('|') !== 'Difficult_Distractors|Random_Distractors|name' ||
          typeof model !== 'string' || !model.trim() || seen.has(model)) throw new Error('Invalid VASR model');
      seen.add(model);
      const score = accuracy(item.Difficult_Distractors);
      if (model === 'Humans') {
        if (item.Random_Distractors !== '') throw new Error('Unexpected VASR human result');
        continue;
      }
      const known = ['ViT', 'Swin', 'DEiT', 'ConvNeXt'].includes(model);
      rows.push({ model, score, ...(known ? { setting: 'Zero-shot arithmetic' } : {}), metrics: { random: accuracy(item.Random_Distractors) } });
    }
    if (!['Humans', 'ViT', 'Swin', 'DEiT', 'ConvNeXt'].every(m => seen.has(m))) throw new Error('Incomplete VASR board');
    return rows;
  },
};
export default board;
