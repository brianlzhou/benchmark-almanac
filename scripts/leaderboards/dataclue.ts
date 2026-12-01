// DataCLUE (CLUE Benchmark): data-centric Chinese NLP benchmark leaderboard from CLUE's public ranking API.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://github.com/CLUEbenchmark/DataCLUE';
const FEED = 'https://www.cluebenchmarks.com/api/dcrankk/';

interface CluesRow {
  id?: string;
  model?: string;
  team?: string;
  date?: string;
  url?: string;
  n_score?: string;
  iflytekdc?: string;
}

const stripNum = (s?: string): number | undefined => {
  if (!s) return undefined;
  const n = Number(s.replace(/<[^>]+>/g, '').trim());
  return Number.isFinite(n) ? n : undefined;
};

const board: Leaderboard = {
  benchmark: 'dataclue',
  url: PAGE,
  feed: FEED,
  terms: 'Public CLUE Benchmark DataCLUE standings endpoint; cluebenchmarks.com returns 404 for robots.txt.',
  parts: {
    iflytekdc: 'IFLYTEKDC',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const fd = new FormData();
    fd.append('page', '1');
    const payload = await fetchJson<{ status?: number; data?: CluesRow[] }>(FEED, { method: 'POST', body: fd });
    if (payload.status !== 1 || !Array.isArray(payload.data)) throw new Error('DataCLUE API error');
    const rows: LeaderboardRow[] = [];
    for (const r of payload.data) {
      const model = r.model?.trim();
      const score = stripNum(r.n_score);
      if (!model || score === undefined || /^human$/i.test(model)) continue;
      const ifly = stripNum(r.iflytekdc);
      const metrics: Record<string, number> = {};
      if (ifly !== undefined) metrics.iflytekdc = ifly;
      rows.push({
        model,
        submitter: r.team?.trim() || undefined,
        date: r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : undefined,
        score,
        link: r.url && /^https?:\/\//.test(r.url) ? r.url : undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`DataCLUE: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
