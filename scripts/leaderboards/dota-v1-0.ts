// DOTA v1.0 (Wuhan University CAPTAIN): Task 1 oriented bounding boxes (OBB) leaderboard.
// The results page loads DataTables JSON from leaderboards/learderboard1.txt (site's own filename).
// mAP and per-class AP values are 0 to 1 fractions and converted to percent (0 to 100) to match unit "%".
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://captain-whu.github.io/DOTA/results.html';
const FEED = 'https://captain-whu.github.io/DOTA/leaderboards/learderboard1.txt';

const CLASSES: [string, string][] = [
  ['Plane', 'Plane'],
  ['BD', 'Baseball diamond'],
  ['Bridge', 'Bridge'],
  ['GTF', 'Ground track field'],
  ['SV', 'Small vehicle'],
  ['LV', 'Large vehicle'],
  ['Ship', 'Ship'],
  ['TC', 'Tennis court'],
  ['BC', 'Basketball court'],
  ['ST', 'Storage tank'],
  ['SBF', 'Soccer-ball field'],
  ['RA', 'Roundabout'],
  ['Harbor', 'Harbor'],
  ['SP', 'Swimming pool'],
  ['HC', 'Helicopter'],
];

interface DotaEntry {
  TeamNames?: string;
  Institute?: string;
  mAP?: number | string;
  date?: string;
  created_date?: string;
  [k: string]: unknown;
}

const pct = (v: unknown): number | undefined => {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n <= 1 ? Number((n * 100).toFixed(2)) : Number(n.toFixed(2));
};

const board: Leaderboard = {
  benchmark: 'dota-v1-0',
  url: PAGE,
  feed: FEED,
  terms: 'Public static GitHub Pages leaderboard published by the DOTA authors at Wuhan University.',
  parts: Object.fromEntries(CLASSES.map(([k, name]) => [k, { name, group: 'Category', unit: '%' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<{ data?: DotaEntry[] }>(FEED);
    const list = payload.data ?? [];
    if (!list.length) throw new Error('DOTA v1.0 Task 1 leaderboard data empty');
    const rows: LeaderboardRow[] = [];
    for (const item of list) {
      const model = String(item.TeamNames ?? '').replace(/\s+/g, ' ').trim();
      const score = pct(item.mAP);
      if (!model || score === undefined || score <= 0) continue;
      const rawDate = String(item.date ?? item.created_date ?? '');
      const date = rawDate.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
      const submitter = String(item.Institute ?? '').replace(/\s+/g, ' ').trim() || undefined;
      const metrics: Record<string, number> = {};
      for (const [k] of CLASSES) {
        const v = pct(item[k]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model,
        score,
        setting: 'Task 1 (Oriented Bounding Boxes)',
        ...(date ? { date } : {}),
        ...(submitter ? { submitter } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 50) throw new Error(`DOTA v1.0 has only ${rows.length} scored rows`);
    return rows;
  },
};

export default board;
