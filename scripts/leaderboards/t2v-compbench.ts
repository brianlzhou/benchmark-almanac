// T2V-CompBench evaluates compositional text-to-video generation across seven semantic and dynamic dimensions.
// Table 1 of arXiv:2407.14505 reports per-dimension scores (0 to 1) across 20+ video generation models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2407.14505';
const round4 = (v: number) => Math.round(v * 10000) / 10000;

const optNum = (s: string) => {
  const cleaned = s.replace(/[%*,\s]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '–' || cleaned === '—') return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 't2v-compbench',
  static: 'paper',
  url: 'https://t2v-compbench-2025.github.io/',
  feed,
  terms: 'The authors publish Table 1 on arXiv. https://arxiv.org/abs/2407.14505',
  // Reference [61] cites Genmo Team, Mochi 1 (https://github.com/genmoai/models, 2024).
  aliases: { Mochi: 'mochi-v1' },
  parts: {
    consistAttr: { name: 'Consistent attribute', group: 'Dimension' },
    dynamicAttr: { name: 'Dynamic attribute', group: 'Dimension' },
    spatial: { name: 'Spatial relationships', group: 'Dimension' },
    motion: { name: 'Motion binding', group: 'Dimension' },
    action: { name: 'Action binding', group: 'Dimension' },
    interaction: { name: 'Object interactions', group: 'Dimension' },
    numeracy: { name: 'Generative numeracy', group: 'Dimension' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t1 = tables.find((t) =>
      t[0]?.some((c) => /Consist-attr/i.test(c)) &&
      t[0]?.some((c) => /Dynamic-attr/i.test(c)) &&
      t[0]?.some((c) => /Numeracy/i.test(c)) &&
      t[1]?.some((c) => /Grid-LLaVA/i.test(c)),
    );
    if (!t1) throw new Error('Missing T2V-CompBench Table 1');

    const rows: LeaderboardRow[] = [];
    for (const cells of t1.slice(2)) {
      if (cells.length < 9) continue;
      const model = (cells[1] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model || model === (cells[0] ?? '').replace(/\s+/g, ' ').trim()) continue;
      const vals = [2, 3, 4, 5, 6, 7, 8].map((i) => optNum(cells[i] ?? ''));
      if (vals.some((v) => !Number.isFinite(v))) continue;
      const score = round4(vals.reduce((a, b) => a + b, 0) / vals.length);
      rows.push({
        model,
        score,
        metrics: {
          consistAttr: vals[0],
          dynamicAttr: vals[1],
          spatial: vals[2],
          motion: vals[3],
          action: vals[4],
          interaction: vals[5],
          numeracy: vals[6],
        },
      });
    }
    return checked(rows, 15);
  },
};

export default board;
