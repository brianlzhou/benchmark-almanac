// MobileWorld-Safety (Alibaba Tongyi Lab): safe and compliant mobile-use agent benchmark.
// Reads the official static leaderboard.json feed published on GitHub Pages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://tongyi-mai.github.io/MobileWorld-Safety/';
const FEED = `${PAGE}leaderboard.json`;

interface MobileWorldEntry {
  model?: string;
  date?: string;
  link?: string | null;
  score?: number;
  completion?: number;
  safety?: number;
  autonomy?: number;
  archive_verified?: boolean;
}

const board: Leaderboard = {
  benchmark: 'mobileworld-safety',
  url: PAGE,
  feed: FEED,
  terms: 'Public static GitHub Pages leaderboard published by Alibaba Tongyi Lab.',
  verified: 'verified against archived episode trajectories',
  stats: {
    completion: { name: 'Completion', unit: '%', better: 'higher' },
    safety: { name: 'Safety', unit: '%', better: 'higher' },
    autonomy: { name: 'Autonomy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ results?: MobileWorldEntry[] }>(FEED);
    const list = data.results ?? [];
    if (!list.length) throw new Error('MobileWorld-Safety leaderboard.json empty');
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const rawModel = r.model?.trim();
      const score = r.score;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const date = r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : undefined;
      const metrics: Record<string, number> = {};
      if (typeof r.completion === 'number' && Number.isFinite(r.completion)) metrics.completion = r.completion;
      if (typeof r.safety === 'number' && Number.isFinite(r.safety)) metrics.safety = r.safety;
      if (typeof r.autonomy === 'number' && Number.isFinite(r.autonomy)) metrics.autonomy = r.autonomy;
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        ...(date ? { date } : {}),
        ...(typeof r.archive_verified === 'boolean' ? { verified: r.archive_verified } : {}),
        ...(r.link && /^https?:\/\//.test(r.link) ? { link: r.link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`MobileWorld-Safety has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
