// SUN RGB-D 3D object detection test leaderboard on SOTA2 Research. Reads mAP@0.25 as headline score
// and keeps all ten object-class average precisions in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://www.sota2.com/research/sota/3d-object-detection-on-sun-rgbd-test';

const CLASS_COLS: readonly [header: string, key: string, label: string][] = [
  ['AP (bathtub)', 'bathtub', 'Bathtub AP'],
  ['AP (bed)', 'bed', 'Bed AP'],
  ['AP (bookshelf)', 'bookshelf', 'Bookshelf AP'],
  ['AP (chair)', 'chair', 'Chair AP'],
  ['AP (desk)', 'desk', 'Desk AP'],
  ['AP (dresser)', 'dresser', 'Dresser AP'],
  ['AP (nightstand)', 'nightstand', 'Nightstand AP'],
  ['AP (sofa)', 'sofa', 'Sofa AP'],
  ['AP (table)', 'table', 'Table AP'],
  ['AP (toilet)', 'toilet', 'Toilet AP'],
];

const board: Leaderboard = {
  benchmark: 'sunrgbd',
  host: 'SOTA2 Research',
  url: URL,
  feed: `${URL} (HTML leaderboard table)`,
  terms: 'SOTA2 Research publishes this public leaderboard table. The almanac credits and links SOTA2 Research.',
  headline: 'Mean average precision (mAP at IoU 0.25) on SUN RGB-D test from SOTA2 Research, with per-class APs in parts.',
  parts: Object.fromEntries(CLASS_COLS.map(([, k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl[0]?.some((c) => c.text === 'Method') && tbl[0]?.some((c) => c.text === 'mAP'));
    if (!t) throw new Error('SOTA2 SUN RGB-D table missing');
    const head = t[0].map((c) => c.text);
    const methodIdx = head.indexOf('Method');
    const mapIdx = head.indexOf('mAP');
    if (methodIdx < 0 || mapIdx < 0) throw new Error('SOTA2 SUN RGB-D table missing Method or mAP');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawMethod = (r[methodIdx]?.text ?? '').trim();
      const score = num(r[mapIdx]?.text ?? '');
      if (!rawMethod || score === undefined) continue;
      // Strip repeated "IoU threshold=0.25" badge text and trailing YYYY.MM stamp from SOTA2 cell
      const dateMatch = rawMethod.match(/\b(20\d{2})\.(\d{2})\b/);
      const date = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-01` : undefined;
      const settingMatch = rawMethod.match(/IoU threshold=[\d.]+/i);
      const model = rawMethod
        .replace(/\s*IoU threshold=[\d.]+\s*/gi, ' ')
        .replace(/\b20\d{2}\.\d{2}\b/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!model) continue;
      const metrics: Record<string, number> = {};
      for (const [colName, key] of CLASS_COLS) {
        const idx = head.indexOf(colName);
        if (idx < 0) continue;
        const v = num(r[idx]?.text ?? '');
        if (v !== undefined) metrics[key] = v;
      }
      rows.push({
        model,
        score,
        ...(settingMatch ? { setting: settingMatch[0] } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 SUN RGB-D rows on SOTA2, got ${rows.length}`);
    return rows;
  },
};
export default board;
