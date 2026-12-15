import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.23841';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  // Section 3.2 and Zhao et al. (2025) specify Hunyuan3D 2.0
  if (s === 'Hunyuan-2.0') return 'Hunyuan3D-2';
  return s;
}

export default {
  benchmark: 't23d-compbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from T23D-CompBench (arXiv:${ARXIV}, Table 3), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    single: { name: 'Single Object', group: 'Object', unit: 'rating', better: 'higher' },
    multiple: { name: 'Multiple Objects', group: 'Object', unit: 'rating', better: 'higher' },
    spatial: { name: 'Spatial', group: 'Relationship', unit: 'rating', better: 'higher' },
    nonSpatial: { name: 'Non-Spatial', group: 'Relationship', unit: 'rating', better: 'higher' },
    realistic: { name: 'Realistic', group: 'Style', unit: 'rating', better: 'higher' },
    imaginative: { name: 'Imaginative', group: 'Style', unit: 'rating', better: 'higher' },
    geometryOnly: { name: 'Geometry Only', group: 'Attribute', unit: 'rating', better: 'higher' },
    appearanceOnly: { name: 'Appearance Only', group: 'Attribute', unit: 'rating', better: 'higher' },
    mixed: { name: 'Mixed Attributes', group: 'Attribute', unit: 'rating', better: 'higher' },
    basic: { name: 'Basic Length', group: 'Length', unit: 'rating', better: 'higher' },
    refined: { name: 'Refined Length', group: 'Length', unit: 'rating', better: 'higher' },
    complex: { name: 'Complex Length', group: 'Length', unit: 'rating', better: 'higher' },
  },
  headline:
    'Plain arithmetic mean of human Mean Opinion Score ratings (1 to 5 scale) across all twelve compositional prompt sub-components in Table 3 of T23D-CompBench (arXiv:2509.23841), with all twelve prompt sub-component ratings in parts. Higher is better. Hunyuan-2.0 maps to Hunyuan3D-2 per Section 3.2.',
  aliases: {
    'Hunyuan3D-2': 'hunyuan3d-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /twelve prompt components/i.test(tbl.caption),
    );
    if (!t) throw new Error('t23d-compbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 13) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const nums = r.slice(1, 13).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const score = round(v.reduce((a, b) => a + b, 0) / v.length, 3);
      rows.push({
        model: mapModel(rawModel),
        score,
        metrics: {
          single: v[0],
          multiple: v[1],
          spatial: v[2],
          nonSpatial: v[3],
          realistic: v[4],
          imaginative: v[5],
          geometryOnly: v[6],
          appearanceOnly: v[7],
          mixed: v[8],
          basic: v[9],
          refined: v[10],
          complex: v[11],
        },
      });
    }
    if (rows.length !== 10) throw new Error(`t23d-compbench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
