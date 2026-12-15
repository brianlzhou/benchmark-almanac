// ScreenSpot-Efficiency (OpenDataLab and collaborators): GUI grounding accuracy and response time (H-GATE).
// Reads data/leaderboard.json from the official GitHub Pages leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://dang-ai.github.io/ScreenSpot-Efficiency/leaderboard/';
const FEED = 'https://dang-ai.github.io/ScreenSpot-Efficiency/data/leaderboard.json';

interface ScreenSpotRow {
  gpu?: string;
  model?: string;
  mode?: string;
  setting?: string;
  accS?: number | null;
  acc?: number | null;
  accHuman?: number | null;
  time?: number | null;
  p95?: number | null;
  hgate?: number | null;
}

const board: Leaderboard = {
  benchmark: 'screenspot-efficiency',
  url: PAGE,
  feed: FEED,
  terms: 'Public static GitHub Pages leaderboard published by the ScreenSpot-Efficiency authors (OpenDataLab and collaborators).',
  stats: {
    acc: { name: 'Overall accuracy', unit: '%', better: 'higher' },
    accStatic: { name: 'Static accuracy', unit: '%', better: 'higher' },
    accHuman: { name: 'Human-pace accuracy', unit: '%', better: 'higher' },
    latency: { name: 'Mean response time', unit: 'seconds', better: 'lower' },
    p95Latency: { name: 'P95 response time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ results?: ScreenSpotRow[] }>(FEED);
    const list = data.results ?? [];
    if (!list.length) throw new Error('ScreenSpot-Efficiency leaderboard.json empty');
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const rawModel = r.model?.trim();
      const score = r.hgate;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const setting = [r.gpu, r.mode && !/^default$/i.test(r.mode) ? r.mode : '', r.setting || '']
        .filter(Boolean)
        .join(', ') || undefined;
      const metrics: Record<string, number> = {};
      if (typeof r.acc === 'number' && Number.isFinite(r.acc)) metrics.acc = r.acc;
      if (typeof r.accS === 'number' && Number.isFinite(r.accS)) metrics.accStatic = r.accS;
      if (typeof r.accHuman === 'number' && Number.isFinite(r.accHuman)) metrics.accHuman = r.accHuman;
      if (typeof r.time === 'number' && Number.isFinite(r.time)) metrics.latency = r.time;
      if (typeof r.p95 === 'number' && Number.isFinite(r.p95)) metrics.p95Latency = r.p95;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 50) throw new Error(`ScreenSpot-Efficiency has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
