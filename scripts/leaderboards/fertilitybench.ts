// FertilityBench (HoldsTrue): specialist-graded clinical fertility questions out of 10 across 20 private cases.
// Reads the inline SITE object literal from holdstrue.in without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardAmbiguousModel, parseHumanDate } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://holdstrue.in/';

interface SiteData {
  asof?: string;
  results?: [string, string | number, number, number][];
}

const board: Leaderboard = {
  benchmark: 'fertilitybench',
  url: URL,
  feed: `${URL} (inline SITE.results data)`,
  terms: 'Public benchmark leaderboard published by HoldsTrue on holdstrue.in.',
  stats: {
    criticalErrors: { name: 'Cases with a critical error', unit: 'count', better: 'lower', note: 'Count of the 20 private cases with a critical error.' },
    consistentCases: { name: 'Cases right on all three runs', unit: 'count', better: 'higher', note: 'Count of the 20 private cases answered correctly across all three runs.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const marker = 'var SITE =';
    const at = html.indexOf(marker);
    if (at < 0) throw new Error('FertilityBench SITE object not found');
    const start = html.indexOf('{', at + marker.length);
    const site = jsLiteral<SiteData>(html, start);
    const list = site.results ?? [];
    if (!list.length) throw new Error('FertilityBench SITE.results empty');
    const date = parseHumanDate(site.asof);
    const rows: LeaderboardRow[] = [];
    for (const entry of list) {
      const rawModel = String(entry[0] ?? '').trim();
      const score = Number(entry[1]);
      if (!rawModel || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof entry[2] === 'number' && Number.isFinite(entry[2])) metrics.criticalErrors = entry[2];
      if (typeof entry[3] === 'number' && Number.isFinite(entry[3])) metrics.consistentCases = entry[3];
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        trials: 3,
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`FertilityBench has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
