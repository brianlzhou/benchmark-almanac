// Flash Fiction Stylistic Diversity measures within-model style range across generated stories.
// Higher weighted Gower mean pairwise distance means a wider stylistic range, not higher quality.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/lechmazur/writing_styles/main/README.md';
const board: Leaderboard = {
  benchmark: 'flash-fiction-stylistic-diversity-lech-mazur',
  url: 'https://github.com/lechmazur/writing_styles',
  feed: FEED,
  terms: 'Public repository results. Attribution and source licensing apply.',
  async fetch() {
    const lines = (await fetchText(FEED)).split(/\r?\n/).map((line) => line.trim());
    const heads = lines.flatMap((line, i) => /^\|\s*Rank\s*\|\s*LLM\s*\|\s*Diversity Score\s*\|$/.test(line) ? [i] : []);
    const start = heads[0];
    if (heads.length !== 1 || !/^\|(?:\s*:?-{3,}:?\s*\|){3}$/.test(lines[start + 1] ?? '')) {
      throw new Error('Diversity leaderboard changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(start + 2)) {
      if (!line.startsWith('|')) break;
      const match = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*(\d+(?:\.\d+)?)\s*\|$/);
      if (!match || Number(match[1]) !== rows.length + 1 || !match[2].trim() || !Number.isFinite(Number(match[3]))) {
        throw new Error('Invalid diversity leaderboard row');
      }
      // The publisher reports Kimi K2 and Kimi K2-0905 separately. Only the latter names a snapshot.
      const label = match[2].trim();
      const model = /^Kimi[- ]?K2$/i.test(label) ? label + ' (snapshot unspecified)' : label;
      rows.push({ model, score: Number(match[3]) });
    }
    if (rows.length < 29) throw new Error('Incomplete diversity leaderboard');
    return rows;
  },
};
export default board;
