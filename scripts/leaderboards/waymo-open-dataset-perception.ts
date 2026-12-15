// Waymo Open Dataset Perception benchmarks 3D object detection and tracking from autonomous driving
// LiDAR and camera sensors. The official Waymo 3D Detection leaderboard ranks submissions by LEVEL 2
// mAPH (%) across all non-sign object types (ALL_NS: Vehicle, Pedestrian, Cyclist). Per-class LEVEL 2
// mAPH scores are kept in parts and AP/APH metrics are kept in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://waymo.com/open/challenges/2020/3d-detection/';

interface WaymoEntry {
  id: number;
  method_name: string;
  object_class: string;
  sensors?: string[];
  mean_avg_precision_l1?: number;
  mean_avg_precision_heading_l1?: number;
  mean_avg_precision_l2?: number;
  mean_avg_precision_heading_l2?: number;
  submission_time?: number;
  url?: string;
}

const sensorNames: Record<string, string> = {
  L: 'LiDAR',
  CL: 'Camera and LiDAR',
  LT: 'LiDAR (top)',
  C: 'Camera',
};

const pct = (v: number) => Number((v * 100).toFixed(2));

const board: Leaderboard = {
  benchmark: 'waymo-open-dataset-perception',
  url: feed,
  feed,
  terms: 'Waymo publishes the open dataset challenge leaderboard under the terms at https://waymo.com/open/terms/.',
  parts: {
    vehicle: { name: 'Vehicle LEVEL 2 mAPH', unit: '%' },
    pedestrian: { name: 'Pedestrian LEVEL 2 mAPH', unit: '%' },
    cyclist: { name: 'Cyclist LEVEL 2 mAPH', unit: '%' },
  },
  stats: {
    apL2: { name: 'LEVEL 2 mAP', unit: '%', better: 'higher' },
    aphL1: { name: 'LEVEL 1 mAPH', unit: '%', better: 'higher' },
    apL1: { name: 'LEVEL 1 mAP', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const m = html.match(/data-table="([^"]+)"/);
    if (!m) throw new Error('Missing Waymo leaderboard data-table attribute');
    const raw = m[1]
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'");
    const parsed = JSON.parse(raw) as { rows?: WaymoEntry[] };
    const entries = parsed.rows ?? [];
    if (!entries.length) throw new Error('Waymo leaderboard JSON contains no rows');

    const byId = new Map<number, Record<string, number>>();
    for (const r of entries) {
      if (typeof r.mean_avg_precision_heading_l2 !== 'number') continue;
      const cls = byId.get(r.id) ?? {};
      cls[r.object_class] = pct(r.mean_avg_precision_heading_l2);
      byId.set(r.id, cls);
    }

    const bestByKey = new Map<string, LeaderboardRow>();
    for (const r of entries) {
      if (r.object_class !== 'ALL_NS') continue;
      const model = r.method_name?.trim();
      const rawScore = r.mean_avg_precision_heading_l2;
      if (!model || typeof rawScore !== 'number' || !Number.isFinite(rawScore)) continue;
      const score = pct(rawScore);
      const sensorKey = (r.sensors ?? []).join('+');
      const setting = sensorNames[sensorKey] ?? (sensorKey || undefined);
      const key = `${model}\0${setting ?? ''}`;
      const existing = bestByKey.get(key);
      if (existing && existing.score >= score) continue;
      const cls = byId.get(r.id) ?? {};
      const metrics: Record<string, number> = {};
      if (cls.VEHICLE !== undefined) metrics.vehicle = cls.VEHICLE;
      if (cls.PEDESTRIAN !== undefined) metrics.pedestrian = cls.PEDESTRIAN;
      if (cls.CYCLIST !== undefined) metrics.cyclist = cls.CYCLIST;
      if (typeof r.mean_avg_precision_l2 === 'number') metrics.apL2 = pct(r.mean_avg_precision_l2);
      if (typeof r.mean_avg_precision_heading_l1 === 'number') metrics.aphL1 = pct(r.mean_avg_precision_heading_l1);
      if (typeof r.mean_avg_precision_l1 === 'number') metrics.apL1 = pct(r.mean_avg_precision_l1);
      const date = typeof r.submission_time === 'number' && r.submission_time > 0
        ? new Date(r.submission_time).toISOString().slice(0, 10)
        : undefined;
      const link = r.url?.startsWith('/') ? `https://waymo.com${r.url}` : undefined;
      bestByKey.set(key, { model, setting, score, date, link, metrics });
    }
    return checked([...bestByKey.values()], 140);
  },
};

export default board;
