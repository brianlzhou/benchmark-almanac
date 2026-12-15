import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://v-gamegym.github.io/leaderboard.html';
const FEED = 'https://v-gamegym.github.io/leaderboard.html';

const board: Leaderboard = {
  benchmark: 'v-gamegym',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  parts: {
    code: { name: 'Code', group: 'Dimension' },
    screenshot: { name: 'Screenshot', group: 'Dimension' },
    video: { name: 'Video', group: 'Dimension' },
  },
  stats: {
    total_games: { name: 'Total Games Evaluated', unit: 'count' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /Final Score/i.test(c.text)));
    if (!table) throw new Error('V-GameGym leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 8) continue;
      const rawName = cleanModelName(r[1].text);
      const score = num(r[2]?.text);
      if (!rawName || score === undefined) continue;

      let name = rawName;
      let setting: string | undefined;
      if (/-thinking$/i.test(rawName) && /^claude-sonnet-4-20250514-thinking$/i.test(rawName)) {
        name = 'claude-sonnet-4-20250514';
        setting = 'thinking';
      }

      const metrics: Record<string, number> = {};
      const code = num(r[3]?.text);
      const screenshot = num(r[4]?.text);
      const video = num(r[5]?.text);
      const totalGames = num(r[7]?.text);
      if (code !== undefined) metrics.code = code;
      if (screenshot !== undefined) metrics.screenshot = screenshot;
      if (video !== undefined) metrics.video = video;
      if (totalGames !== undefined) metrics.total_games = totalGames;

      const row: LeaderboardRow = {
        model: guardSnapshot(name),
        score,
        metrics,
      };
      if (setting) row.setting = setting;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No V-GameGym rows parsed');
    return rows;
  },
};

export default board;
