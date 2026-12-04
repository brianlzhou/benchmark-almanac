// Director Arena: Vlog (UniPat AI) evaluates AI agents editing raw life footage into finished vlogs,
// ranked by Elo from expert pairwise comparisons.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE_URL = 'https://unipat.ai/index/director-arena';
const FALLBACK_FEED = 'https://unipat.ai/static/director-arena/leaderboard.js';

const board: Leaderboard = {
  benchmark: 'director-arena',
  url: PAGE_URL,
  feed: FALLBACK_FEED,
  terms: 'UniPat AI publishes the Director Arena leaderboard publicly at unipat.ai/index/director-arena. Results are credited to UniPat AI.',
  async fetch() {
    const html = await fetchText(PAGE_URL);
    const scriptMatch = html.match(/src="(\/static\/director-arena\/leaderboard\.js[^"]*)"/);
    const jsUrl = scriptMatch ? `https://unipat.ai${scriptMatch[1]}` : FALLBACK_FEED;
    const js = await fetchText(jsUrl);

    const updatedMatch = js.match(/updated:\s*['"](\d{4}-\d{2}-\d{2})['"]/);
    const date = updatedMatch?.[1];

    const rows: LeaderboardRow[] = [];
    for (const m of js.matchAll(/\{\s*id:\s*'[^']+',\s*name:\s*'([^']+)',\s*agent:\s*'([^']+)',[^}]*?elo:\s*([0-9.]+)/g)) {
      const model = m[1].trim();
      const harness = m[2].trim();
      const score = Number.parseFloat(m[3]);
      if (model && Number.isFinite(score)) {
        rows.push({ model, score, harness, date });
      }
    }
    if (rows.length < 8) throw new Error(`Director Arena returned only ${rows.length} rows`);
    return rows;
  },
};
export default board;
