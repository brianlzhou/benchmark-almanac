import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2001.11190';
const pct = (v: number) => Math.round(v * 1000) / 10;

const PARTS: [string, string, number][] = [
  ['parenchyma', 'Parenchyma', 1],
  ['coveredKidney', 'Covered Kidney', 2],
  ['instrumentShaft', 'Instrument Shaft', 3],
  ['instrumentClasper', 'Instrument Clasper', 4],
  ['instrumentWrist', 'Instrument Wrist', 5],
  ['thread', 'Thread', 6],
  ['needle', 'Needle', 7],
  ['usProbe', 'US Probe', 8],
  ['intestine', 'Intestine', 9],
  ['clips', 'Clips', 10],
];

export default {
  benchmark: 'endovis-2018-robotic-scene-segmentation',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table V of arXiv:2001.11190 (Allan et al., MICCAI 2018 EndoVis Robotic Scene Segmentation Sub-Challenge).',
  headline: 'Overall mean IoU (%) averaged across all four test datasets for all 18 participating teams from Table V of arXiv:2001.11190.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 19 && (g[0]?.length ?? 0) === 12 && /Parenchyma/i.test(g[0]?.[1] ?? '') && /Covered Kidney/i.test(g[0]?.[2] ?? '') && /Clips/i.test(g[0]?.[10] ?? '') && /Overall/i.test(g[0]?.[11] ?? ''),
    );
    if (!t) throw new Error('endovis-2018-robotic-scene-segmentation: Table V not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /^Average$/i.test(model)) continue;
      const overall = num(r[11]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = num(r[col]);
        if (v !== undefined) metrics[k] = pct(v);
      }
      rows.push({ model, score: pct(overall), metrics });
    }
    if (rows.length !== 18) throw new Error(`endovis-2018-robotic-scene-segmentation: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
