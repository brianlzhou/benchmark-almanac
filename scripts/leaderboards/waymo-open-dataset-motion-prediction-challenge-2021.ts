// Waymo Open Dataset Motion Prediction Challenge 2021.
// The static page embeds the complete leaderboard table as JSON inside <w-open-leaderboard data-table="...">.
// Keeps All-agent rows averaged across 3s, 5s and 8s horizons (object_type === 'All', measurement_time_seconds === 'Avg'),
// ranked by mAP (higher is better). Per-object-type mAP (Vehicle, Pedestrian, Cyclist) go in parts and minADE, minFDE,
// miss rate, overlap rate and Soft mAP go in stats. Duplicate method names keep the highest mAP submission.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://waymo.com/open/challenges/2021/motion-prediction/';

interface MotionMetric {
  object_type?: string;
  measurement_time_seconds?: number;
  mean_average_precision?: number;
}

interface WaymoRow {
  method_name?: string;
  object_type?: string;
  measurement_time_seconds?: number | string;
  mean_average_precision?: number;
  soft_mean_average_precision?: number;
  min_ade?: number;
  min_fde?: number;
  miss_rate?: number;
  overlap_rate?: number;
  submission_time?: number;
  url?: string;
  motion_metrics?: MotionMetric[];
}

function decodeAttr(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&#x27;/g, "'");
}

const board: Leaderboard = {
  benchmark: 'waymo-open-dataset-motion-prediction-challenge-2021',
  url: URL,
  feed: `${URL} (embedded w-open-leaderboard data-table JSON)`,
  terms: 'Public Waymo Open Dataset challenge leaderboard page; waymo.com robots.txt allows /open/challenges/.',
  parts: {
    vehicle: { name: 'Vehicle mAP', group: 'Object type' },
    pedestrian: { name: 'Pedestrian mAP', group: 'Object type' },
    cyclist: { name: 'Cyclist mAP', group: 'Object type' },
  },
  stats: {
    softMap: { name: 'Soft mAP', unit: 'score', better: 'higher' },
    minAde: { name: 'minADE', unit: 'score', better: 'lower', note: 'Minimum average displacement error in meters.' },
    minFde: { name: 'minFDE', unit: 'score', better: 'lower', note: 'Minimum final displacement error in meters.' },
    missRate: { name: 'Miss rate', unit: 'score', better: 'lower' },
    overlapRate: { name: 'Overlap rate', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL, {}, 3, 120_000);
    const match = html.match(/<w-open-leaderboard[^>]*\bdata-table="([^"]+)"/i);
    if (!match) throw new Error('Waymo 2021 motion prediction data-table attribute missing');
    const parsed = JSON.parse(decodeAttr(match[1])) as { rows?: WaymoRow[] };
    if (!Array.isArray(parsed.rows) || !parsed.rows.length) throw new Error('Waymo 2021 rows empty');
    const best = new Map<string, LeaderboardRow>();
    for (const r of parsed.rows) {
      if (r.object_type !== 'All' || r.measurement_time_seconds !== 'Avg') continue;
      const model = r.method_name?.trim();
      const map = r.mean_average_precision;
      if (!model || typeof map !== 'number' || !Number.isFinite(map)) continue;
      const prev = best.get(model);
      if (prev && prev.score >= map) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.soft_mean_average_precision === 'number' && Number.isFinite(r.soft_mean_average_precision) && r.soft_mean_average_precision > 0) {
        metrics.softMap = Number(r.soft_mean_average_precision.toFixed(4));
      }
      if (typeof r.min_ade === 'number' && Number.isFinite(r.min_ade)) metrics.minAde = Number(r.min_ade.toFixed(4));
      if (typeof r.min_fde === 'number' && Number.isFinite(r.min_fde)) metrics.minFde = Number(r.min_fde.toFixed(4));
      if (typeof r.miss_rate === 'number' && Number.isFinite(r.miss_rate)) metrics.missRate = Number(r.miss_rate.toFixed(4));
      if (typeof r.overlap_rate === 'number' && Number.isFinite(r.overlap_rate)) metrics.overlapRate = Number(r.overlap_rate.toFixed(4));
      for (const mm of r.motion_metrics ?? []) {
        if (mm.measurement_time_seconds !== -1 || typeof mm.mean_average_precision !== 'number' || !Number.isFinite(mm.mean_average_precision)) continue;
        if (mm.object_type === 'Vehicle') metrics.vehicle = Number(mm.mean_average_precision.toFixed(4));
        else if (mm.object_type === 'Pedestrian') metrics.pedestrian = Number(mm.mean_average_precision.toFixed(4));
        else if (mm.object_type === 'Cyclist') metrics.cyclist = Number(mm.mean_average_precision.toFixed(4));
      }
      const date = typeof r.submission_time === 'number' && Number.isFinite(r.submission_time)
        ? new Date(r.submission_time).toISOString().slice(0, 10)
        : undefined;
      const link = r.url?.startsWith('/') ? `https://waymo.com${r.url}` : undefined;
      best.set(model, {
        model,
        score: Number(map.toFixed(4)),
        ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {}),
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    const rows = [...best.values()];
    if (rows.length < 50) throw new Error(`Waymo 2021 Motion Prediction: expected at least 50 methods, got ${rows.length}`);
    return rows;
  },
};

export default board;
