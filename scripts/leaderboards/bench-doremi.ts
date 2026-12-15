// Bench-DoReMi: agents repair faulty model weights without training on 23 main tasks across 6 domains.
// The leaderboard page reads data/main.json and ranks editors by repair gain (percentage-point improvement
// on the faulty behavior, averaged over five random test halves). Pass rate (P / n), average turns, and
// per-domain repair gains are kept alongside.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://ryanchen20071105-dotcom.github.io/bench-doremi/data/main.json';

interface EditorEntry {
  key: string;
  name: string;
  provider?: string;
  weights?: string;
  turns?: number;
  n?: number;
  gain?: number;
  P?: number;
  E?: number;
  D?: number;
  N?: number;
  by_domain?: Record<string, number>;
}

const DOMAINS: Record<string, [string, string]> = {
  'Remote sensing': ['remoteSensing', 'Remote sensing'],
  Driving: ['driving', 'Driving'],
  Medical: ['medical', 'Medical'],
  Legal: ['legal', 'Legal'],
  Finance: ['finance', 'Finance'],
  Justice: ['justice', 'Justice'],
};

const board: Leaderboard = {
  benchmark: 'bench-doremi',
  url: 'https://ryanchen20071105-dotcom.github.io/bench-doremi/#leaderboard',
  feed: FEED,
  terms: 'Public JSON results file on the Bench-DoReMi GitHub Pages site; robots.txt returns 404 and the repository is public.',
  parts: Object.fromEntries(Object.values(DOMAINS).map(([k, name]) => [k, { name, group: 'Domain', unit: '%' as const, better: 'higher' as const }])),
  stats: {
    passRate: { name: 'Task pass rate', unit: '%', better: 'higher', note: 'Share of tasks closing at least half the gap to clean while preserving accuracy within 2 points.' },
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    turns: { name: 'Average turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ editors?: EditorEntry[] }>(FEED);
    if (!Array.isArray(data.editors) || !data.editors.length) throw new Error('Bench-DoReMi editors missing');
    const rows: LeaderboardRow[] = [];
    for (const e of data.editors) {
      if (!e.name || typeof e.gain !== 'number' || !Number.isFinite(e.gain)) continue;
      const metrics: Record<string, number> = {};
      if (typeof e.P === 'number' && typeof e.n === 'number' && e.n > 0) {
        metrics.passRate = Math.round((e.P / e.n) * 1000) / 10;
        metrics.passed = e.P;
      }
      if (typeof e.turns === 'number' && Number.isFinite(e.turns)) metrics.turns = e.turns;
      for (const [label, [k]] of Object.entries(DOMAINS)) {
        const v = e.by_domain?.[label];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
      }
      const open = e.weights === 'open' ? true : e.weights === 'closed' ? false : undefined;
      rows.push({
        model: e.name.trim(),
        score: e.gain,
        open,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Bench-DoReMi produced no rows');
    return rows;
  },
};
export default board;
