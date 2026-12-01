// BenchCAD official leaderboard (github.com/BenchCAD/BenchCAD-main/blob/main/leaderboard.json).
// Uses the Vision2Code primary composite score (total * 100) for independently re-graded models,
// excluding control/blank-image baselines and ungraded self-reported placeholders. Keeps voxel IoU
// score, execution rate, and the other three BenchCAD task scores (VisionQA, CodeQA, CodeEdit) in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface BenchCadRow {
  model?: string;
  think?: string;
  thinking?: boolean;
  class?: string;
  total?: number | null;
  accuracy?: number | null;
  iou_score?: number | null;
  exec?: number | null;
  tested?: string;
  self_reported?: boolean;
}

interface BenchCadPayload {
  tasks?: {
    vision2code?: { rows?: BenchCadRow[] };
    visionqa?: { rows?: BenchCadRow[] };
    codeqa?: { rows?: BenchCadRow[] };
    codeedit?: { rows?: BenchCadRow[] };
  };
}

const URL = 'https://github.com/BenchCAD/BenchCAD-main/blob/main/LEADERBOARD.md';
const FEED = 'https://raw.githubusercontent.com/BenchCAD/BenchCAD-main/main/leaderboard.json';

function rowKey(r: BenchCadRow): string {
  const think = r.think ?? (r.thinking ? 'thinking' : '');
  return `${(r.model ?? '').trim().toLowerCase()}|${think ? 'think' : 'base'}`;
}

function parseMonth(raw: string | undefined): string | undefined {
  return raw && /^\d{4}-\d{2}$/.test(raw.trim()) ? `${raw.trim()}-01` : undefined;
}

const board: Leaderboard = {
  benchmark: 'benchcad',
  url: URL,
  feed: FEED,
  terms: 'BenchCAD publishes leaderboard.json under MIT and CC BY 4.0 licenses. The almanac credits and links BenchCAD.',
  headline: 'Vision2Code composite score (%) for re-graded models on the official BenchCAD leaderboard, with voxel IoU, execution rate, and the other three tasks in metrics.',
  parts: {
    visionQa: 'VisionQA',
    codeQa: 'CodeQA',
    codeEdit: 'CodeEdit',
  },
  stats: {
    iouScore: { name: 'Vision2Code voxel IoU score', unit: '%', better: 'higher' },
    execRate: { name: 'Execution rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<BenchCadPayload>(FEED);
    const v2c = data.tasks?.vision2code?.rows;
    if (!Array.isArray(v2c)) throw new Error('BenchCAD leaderboard.json missing vision2code rows');

    const indexTask = (rows: BenchCadRow[] | undefined, field: 'total' | 'accuracy') => {
      const m = new Map<string, number>();
      for (const r of rows ?? []) {
        if (r.class === 'control' || r.self_reported) continue;
        const val = r[field];
        if (typeof val === 'number' && Number.isFinite(val)) {
          const k = rowKey(r);
          const prev = m.get(k);
          if (prev === undefined || val > prev) m.set(k, val * 100);
        }
      }
      return m;
    };

    const vqaMap = indexTask(data.tasks?.visionqa?.rows, 'total');
    const cqaMap = indexTask(data.tasks?.codeqa?.rows, 'total');
    const editMap = indexTask(data.tasks?.codeedit?.rows, 'accuracy');

    const rows: LeaderboardRow[] = [];
    for (const r of v2c) {
      if (!r.model || r.class === 'control' || r.self_reported) continue;
      if (typeof r.total !== 'number' || !Number.isFinite(r.total)) continue;
      const key = rowKey(r);
      const metrics: Record<string, number> = {};
      if (typeof r.iou_score === 'number' && Number.isFinite(r.iou_score)) metrics.iouScore = r.iou_score * 100;
      if (typeof r.exec === 'number' && Number.isFinite(r.exec)) metrics.execRate = r.exec;
      if (vqaMap.has(key)) metrics.visionQa = vqaMap.get(key)!;
      if (cqaMap.has(key)) metrics.codeQa = cqaMap.get(key)!;
      if (editMap.has(key)) metrics.codeEdit = editMap.get(key)!;
      const date = parseMonth(r.tested);
      rows.push({
        model: r.model.trim(),
        score: r.total * 100,
        ...(r.think ? { setting: r.think } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`Expected at least 8 re-graded BenchCAD Vision2Code rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
