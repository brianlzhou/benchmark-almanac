// The July 17 archive contains the June 25 Global Bot Leaderboard.
// Compare every model, score and interval in the HTML against the full-precision JSON.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, nextFlight, jsonAt } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://www.metaculus.com/futureeval/leaderboard/';
const feed = 'https://web.archive.org/web/20260717094144/' + url;
interface Entry {
  user: {
    username: string; is_bot: boolean;
    metadata: { bot_details: {
      display_name: string; metac_bot: boolean; display_in_leaderboard: boolean;
      include_in_calculations: boolean; base_models: {name: string; releaseDate: string}[];
    }};
  } | null;
  aggregation_method: string | null; excluded: boolean; score: number; ci_lower: number; ci_upper: number;
  contribution_count: number; coverage: number; rank: number; calculated_on: string;
}
function entries(html: string): Entry[] {
  const payload = nextFlight(html);
  const at = payload.indexOf('"details":{"id":669,');
  if (at < 0) throw new Error('Missing Metaculus score data');
  const {name, entries: list} = jsonAt<{name:string; entries:Entry[]}>(payload, at + '"details":'.length);
  if (name !== 'Global Bot Leaderboard' || list.length !== 79 || list[0].aggregation_method !== 'Pro Aggregate' ||
      list[1].aggregation_method !== 'Community Aggregate') throw new Error('Review Metaculus leaderboard scope');
  return list.slice(2);
}
// Pin shared display names to the release dates attached to the source bots.
// The release month identifies the catalog snapshot, never a forecast submission date.
const releases: Record<string, [string, string]> = {
  'Kimi K2': ['2025-07-11', 'kimi-k2-jul-2025'],
  'GPT-4o': ['2024-05-13', 'gpt-4o-may-2024'],
  'Gemini 2.0 Flash': ['2025-02-05', 'gemini-2-0-flash-feb-2025'],
  'Gemini 2.5 Pro': ['2025-06-17', 'gemini-2-5-pro-jun-2025'],
  'Gemini 2.5 Flash': ['2025-06-17', 'gemini-2-5-flash-jun-2025'],
  'DeepSeek R1': ['2025-01-20', 'deepseek-r1'],
  'DeepSeek v3': ['2024-12', 'deepseek-v3'],
};
const board: Leaderboard = {
  benchmark: 'futureeval-metaculus', url, feed, static: 'paper', archived: { date: '2026-07-17', url: feed },
  terms: 'Metaculus publishes a public model leaderboard. The Internet Archive preserved this table on July 17, 2026.',
  headline: 'Metaculus unified forecasting score calculated on June 25, 2026. The table includes forecast counts and 95% confidence intervals.',
  aliases: {
    ...Object.fromEntries(Object.entries(releases).map(([name, [, id]]) => [name, id])),
    'Deepseek 3.2': 'deepseek-v3-2',
    'Claude 3.5 Sonnet (Jun)': 'claude-3-5-sonnet',
    'Claude 3.5 Sonnet (Oct)': 'claude-3-5-sonnet-october-2024',
    'Gemma 4 26B': 'gemma-4-26b-a4b',
  },
  stats: {
    forecasts: { name: 'Forecasts', unit: 'count' },
    coverage: { name: 'Coverage', unit: '%' },
    rank: { name: 'Displayed rank', unit: 'count', better: 'lower', note: 'Includes both forecaster groups.' },
    globalRank: { name: 'Global Bot Leaderboard rank', unit: 'count', better: 'lower',
      note: 'Metaculus stores this rank in the global leaderboard data before filtering the displayed table.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const table = tables(html).find(t => t[0]?.map(c => c.text).join('|') === '|Model|Forecasts|Avg Score|95% CI lower|95% CI higher');
    if (!html.includes('The Wayback Machine - ' + feed) || !table || table.length !== 80 ||
        table[1][1].text !== 'Metaculus Pro Forecasters' || table[2][1].text !== 'Metaculus Community') {
      throw new Error('FutureEval archive or table changed');
    }
    const data = entries(html);
    const rows: LeaderboardRow[] = table.slice(3).map((cells, i) => {
      const [rank, label, count, avg, lower, upper] = cells.map(c => c.text);
      const match = label.match(/^(.+?)(?: (High(?: (?:16|32)k)?))? (metac-[\w-]+\+asknews)$/);
      const row = data[i];
      const bot = row.user?.metadata.bot_details;
      if (!match || !row.user?.is_bot || !bot?.metac_bot || !bot.display_in_leaderboard || !bot.include_in_calculations ||
          row.excluded || !row.calculated_on.startsWith('2026-06-25T') || Number(rank) !== i + 3 ||
          row.user.username !== match[3] || label !== bot.display_name + ' ' + row.user.username ||
          bot.base_models.length !== 1 || bot.base_models[0].name !== bot.display_name ||
          !Number.isInteger(row.rank) || row.rank < 1 || !Number.isFinite(row.coverage) || row.coverage < 0 || row.coverage > 1 ||
          !/^\d+$/.test(count) || Number(count) !== row.contribution_count ||
          [row.score, row.ci_lower, row.ci_upper].some((v,j) => !Number.isFinite(v) || v.toFixed(2) !== [avg, lower, upper][j]) ||
          row.ci_lower > row.score || row.ci_upper < row.score) throw new Error('Malformed FutureEval row ' + rank);
      const [, name, effort, id] = match;
      const released = bot.base_models[0].releaseDate;
      // Two November 6 Kimi K2 Thinking variants share the date. Keep High unlisted.
      const kimiHigh = id === 'metac-kimi-k2-high+asknews';
      if (kimiHigh ? released !== '2025-11-06' : releases[name] && released !== releases[name][0]) {
        throw new Error('Review FutureEval release for ' + id);
      }
      const model = kimiHigh ? 'Kimi K2 (Nov 2025)' :
        id === 'metac-gemma-4-26b+asknews' && name === 'Gemma 4' ? 'Gemma 4 26B' : name;
      const setting = effort || (id === 'metac-grok-3-mini-high+asknews' ? 'High' :
        id === 'metac-qwen3-max-thinking+asknews' ? 'thinking' : undefined);
      return { model, score: row.score, low: row.ci_lower, high: row.ci_upper, setting,
        harness: id, metrics: { forecasts: row.contribution_count, coverage: 100 * row.coverage,
          rank: Number(rank), globalRank: row.rank } };
    });
    return rows;
  },
};
export default board;
