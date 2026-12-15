// Meta SA-1B-Hard Human Pose Evaluation measures body and foot joint localization accuracy (Avg-PCK %) on difficult viewpoints, poses, and occlusions.
// Table 3 of the benchmark-introducing SAM 3D Body paper publishes SA1B-Hard Avg-PCK (%) for five 3D human pose models.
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
  benchmark: 'sa-1b-hard-human-pose-evaluation-meta',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.15989',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2602.15989 with robots.txt allowing HTML access.',
  headline: 'SA-1B-Hard human pose Avg-PCK (%) across 5 models in SAM 3D Body Table 3',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('SA1B-Hard') && tbl[1]?.some(c => /Avg-PCK/i.test(c)),
    );
    if (!t) throw new Error('SAM 3D Body Table 3 not found');

    const col = t[0].indexOf('SA1B-Hard');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[col]);
      if (!raw || score === undefined) continue;
      const { model, setting } = parseModel(raw);
      rows.push(setting ? { model, setting, score } : { model, score });
    }
    return checked(rows);
  },
};

export default board;
