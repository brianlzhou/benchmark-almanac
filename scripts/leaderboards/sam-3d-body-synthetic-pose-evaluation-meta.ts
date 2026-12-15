// Meta SAM 3D Body Synthetic Pose Evaluation measures 3D human mesh vertex error (PVE) and joint error (MPJPE) on synthetic single-person renders.
// Table 3 of the benchmark-introducing SAM 3D Body paper publishes Synthetic PVE and MPJPE (lower is better) for five 3D human pose models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2602.15989';

const parseModel = (raw: string): { model: string; setting?: string } => {
  if (/3DB-H Leave-one-out/i.test(raw)) return { model: 'SAM 3D Body (3DB-H)', setting: 'Leave-one-out' };
  if (/3DB-H Full dataset/i.test(raw)) return { model: 'SAM 3D Body (3DB-H)', setting: 'Full dataset' };
  const clean = raw.replace(/\s+[A-Z][\w\u00C0-\u024F.-]+(?:\s+and\s+[\w\u00C0-\u024F.-]+|\s+et\s+al\.)\s*\(\d{4}[a-z]?\)\s*$/, '').trim();
  return { model: clean };
};

const board: Leaderboard = {
  benchmark: 'sam-3d-body-synthetic-pose-evaluation-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.15989',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2602.15989 with robots.txt allowing HTML access.',
  headline: 'Synthetic 3D human pose Per-Vertex Error (PVE, lower is better) in SAM 3D Body Table 3',
  stats: {
    mpjpe: { name: 'Synthetic MPJPE', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('Synthetic') && tbl[0]?.includes('SA1B-Hard'),
    );
    if (!t) throw new Error('SAM 3D Body Table 3 not found');

    const pveCol = t[0].findIndex((h, c) => h === 'Synthetic' && /PVE/i.test(t[1][c] ?? ''));
    const mpjpeCol = t[0].findIndex((h, c) => h === 'Synthetic' && /MPJPE/i.test(t[1][c] ?? ''));
    if (pveCol < 0 || mpjpeCol < 0) throw new Error('Synthetic PVE/MPJPE columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[pveCol]);
      if (!raw || score === undefined) continue;
      const mpjpe = num(r[mpjpeCol]);
      const { model, setting } = parseModel(raw);
      const metrics: Record<string, number> = {};
      if (mpjpe !== undefined) metrics.mpjpe = mpjpe;
      rows.push(setting ? { model, setting, score, metrics } : { model, score, metrics });
    }
    return checked(rows);
  },
};

export default board;
