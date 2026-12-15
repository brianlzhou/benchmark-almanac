// CodeReviewBench (Kodus): AI models finding real bugs in 30 merged OSS pull requests (245 confirmed bugs).
// Reads the public schema.org/Dataset JSON feed published by Kodus (robots.txt explicitly allows all crawlers).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://codereviewbench.com/leaderboard';
const FEED = 'https://codereviewbench.com/api/leaderboard.json';

interface KodusEntry {
  id: string;
  name: string;
  provider?: string;
  mode: string;
  f2: number;
  recall?: number;
  precision?: number;
  f1?: number;
  bugsFound?: number;
  comments?: number;
  costPerPR?: number | null;
  costPerBugFound?: number | null;
  runAt?: string | null;
  url?: string | null;
}

interface KodusFeed {
  models: KodusEntry[];
}

const board: Leaderboard = {
  benchmark: 'codereviewbench-kodus',
  url: URL,
  feed: FEED,
  terms: 'Kodus publishes leaderboard.json publicly with schema.org/Dataset metadata and robots.txt allows all crawlers.',
  reference: ['Kodus'],
  costPer: 'task',
  stats: {
    recall: { name: 'Recall', unit: '%', better: 'higher', note: 'Micro-averaged share of confirmed bugs found.' },
    precision: { name: 'Precision', unit: '%', better: 'higher', note: 'Share of published review comments matching a confirmed bug.' },
    f1: { name: 'F1 score', unit: '%', better: 'higher' },
    bugsFound: { name: 'Bugs found', unit: 'count', better: 'higher', note: 'Confirmed bugs found out of 245.' },
    comments: { name: 'Comments', unit: 'count', note: 'Total review comments posted across 30 pull requests.' },
    costPerBug: { name: 'Cost per bug found', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<KodusFeed>(FEED);
    if (!Array.isArray(data?.models)) throw new Error('CodeReviewBench feed missing models array');
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (!m.name || typeof m.f2 !== 'number' || !Number.isFinite(m.f2)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.recall === 'number' && Number.isFinite(m.recall)) metrics.recall = m.recall;
      if (typeof m.precision === 'number' && Number.isFinite(m.precision)) metrics.precision = m.precision;
      if (typeof m.f1 === 'number' && Number.isFinite(m.f1)) metrics.f1 = m.f1;
      if (typeof m.bugsFound === 'number' && Number.isFinite(m.bugsFound)) metrics.bugsFound = m.bugsFound;
      if (typeof m.comments === 'number' && Number.isFinite(m.comments)) metrics.comments = m.comments;
      if (typeof m.costPerBugFound === 'number' && Number.isFinite(m.costPerBugFound)) metrics.costPerBug = m.costPerBugFound;
      const date = m.runAt && /^\d{4}-\d{2}-\d{2}/.test(m.runAt) ? m.runAt.slice(0, 10) : undefined;
      rows.push({
        model: m.name.trim(),
        score: m.f2,
        harness: 'Kodus',
        ...(m.mode ? { setting: m.mode } : {}),
        ...(date ? { date } : {}),
        ...(typeof m.costPerPR === 'number' && Number.isFinite(m.costPerPR) && m.costPerPR >= 0 ? { cost: m.costPerPR } : {}),
        ...(m.url && /^https?:\/\//.test(m.url) ? { link: m.url } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`CodeReviewBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
