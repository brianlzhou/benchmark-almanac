import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow, BoardPart } from './types.ts';

const subsets = {
  generated: 'Generated images',
  real: 'Real images',
  prem: 'False premise',
  vis: 'Visually challenging',
  insuf: 'Insufficient context',
};
const parts: Record<string, BoardPart> = {};
for (const [id, name] of Object.entries(subsets)) {
  parts[id + '_human'] = { name: name + ' (human)', group: 'Human evaluation' };
  parts[id + '_auto'] = { name: name + ' (automatic)', group: 'Automatic evaluation' };
}
function percent(value: unknown, key: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100) throw new Error('Invalid HaloQuest field ' + key);
  return value;
}

const board: Leaderboard = {
  benchmark: 'haloquest',
  url: 'https://haloquest.github.io/#leaderboard',
  feed: 'https://haloquest.github.io/static/tables/table_content.json',
  terms: 'The HaloQuest team publishes these results on its project page. See the project for terms.',
  headline: 'Overall accuracy from human raters follows the published ranking. Gemini 1.0 Pro grades a second set of results on the same questions.',
  // The date is a month only. Preserve it as the site does. Only the May 2024 GPT-4o release is unambiguous.
  aliases: { 'GPT-4o (May 2024)': 'gpt-4o-may-2024' },
  parts,
  stats: {
    overall_auto: { name: 'Overall accuracy from Gemini 1.0 Pro', unit: '%', better: 'higher' },
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const data: Record<string, unknown>[] = JSON.parse(await fetchText(this.feed, {}, 1));
    if (!Array.isArray(data) || data.length < 16) throw new Error('Incomplete HaloQuest leaderboard');
    const seen = new Set<string>();
    return data.map((item): LeaderboardRow => {
      const name = typeof item?.model === 'string' ? item.model.trim() : '';
      if (!name || typeof item.date !== 'string' || !/^\((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20\d\d\)$/.test(item.date)) {
        throw new Error('Missing HaloQuest model or month');
      }
      const model = name + ' ' + item.date;
      if (seen.has(model)) throw new Error('Duplicate HaloQuest model and month');
      seen.add(model);
      if (typeof item.rank !== 'number' || !Number.isInteger(item.rank) || item.rank < 1 || item.rank > data.length) throw new Error('Invalid HaloQuest rank');
      const metrics: Record<string, number> = { rank: item.rank, overall_auto: percent(item.overall_auto, 'overall_auto') };
      for (const k of Object.keys(parts)) metrics[k] = percent(item[k], k);
      const size = name.match(/\((\d+(?:\.\d+)?)B\)$/);
      return { model, score: percent(item.overall_human, 'overall_human'), params: size ? Number(size[1]) : undefined, metrics };
    });
  },
};
export default board;
