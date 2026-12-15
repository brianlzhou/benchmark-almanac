// go/codegolf Benchmark: 32 problems from Google's 2015 internal contest across 8 languages (256 cells).
// Reads data.json from the public GitHub repository; excludes the human baseline and in-progress runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const URL = 'https://bjin.github.io/go-codegolf-benchmark/#leaderboard';
const FEED = 'https://raw.githubusercontent.com/bjin/go-codegolf-benchmark/master/data.json';

interface GolfLang {
  id: string;
  name: string;
  in_2015?: boolean;
}

interface GolfCompetitor {
  id: string;
  name: string;
  kind: string;
  effort?: string | null;
  in_progress?: boolean;
  unsolved?: number;
  scores?: Record<string, { text?: string } | undefined>;
}

interface GolfFeed {
  languages: GolfLang[];
  competitors: GolfCompetitor[];
}

const board: Leaderboard = {
  benchmark: 'go-codegolf-benchmark',
  url: URL,
  feed: FEED,
  terms: 'The go/codegolf benchmark publishes data.json publicly in its GitHub repository.',
  parts: {
    contested: { name: 'Contested (4 original 2015 languages)', group: 'Subset', unit: '%' },
  },
  stats: {
    unsolved: { name: 'Unsolved cells', unit: 'count', better: 'lower', note: 'Number of the 256 problem-language cells without a passing solution.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<GolfFeed>(FEED);
    if (!Array.isArray(data?.competitors) || !Array.isArray(data?.languages)) {
      throw new Error('go/codegolf feed missing competitors or languages');
    }
    const parts: NonNullable<Leaderboard['parts']> = {
      contested: { name: 'Contested (4 original 2015 languages)', group: 'Subset', unit: '%' },
    };
    const seenLangs = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const c of data.competitors) {
      if (c.kind !== 'model' || c.in_progress) continue;
      const overall = num(c.scores?.overall?.text);
      if (!c.name || overall === undefined || !Number.isFinite(overall)) continue;
      const metrics: Record<string, number> = {};
      const contested = num(c.scores?.contested?.text);
      if (contested !== undefined) metrics.contested = contested;
      for (const lang of data.languages) {
        const val = num(c.scores?.[lang.id]?.text);
        if (val !== undefined) {
          metrics[lang.id] = val;
          seenLangs.add(lang.id);
        }
      }
      if (typeof c.unsolved === 'number' && Number.isFinite(c.unsolved)) metrics.unsolved = c.unsolved;
      rows.push({
        model: c.name.trim(),
        score: overall,
        ...(c.effort ? { setting: c.effort } : {}),
        metrics,
      });
    }
    for (const lang of data.languages) {
      if (seenLangs.has(lang.id)) parts[lang.id] = { name: lang.name, group: 'Language', unit: '%' };
    }
    board.parts = parts;
    if (rows.length < 15) throw new Error(`go/codegolf returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
