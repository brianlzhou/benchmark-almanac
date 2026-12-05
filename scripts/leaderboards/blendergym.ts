// BlenderGym (Stanford University, CVPR 2025 Highlight, arXiv:2504.01786): code-based 3D graphics editing
// across 245 hand-crafted Blender scene pairs in five tasks (blend shape, object placement, procedural geometry,
// lighting, and procedural material editing). Reads the official live HTML leaderboard on blendergym.github.io.
// Per Table 1 of the paper, photometric loss (PL) and negative CLIP (N-CLIP) are reported in 10^-3 for Blend Shape
// and Placement and in 10^-2 for Geometry, Lighting, and Material. We convert Blend Shape and Placement PL/N-CLIP
// to 10^-2 so all five tasks share one consistent scale, and compute the plain mean of photometric loss (lower is
// better) across all five tasks for systems that produced valid executable scripts across every task (systems with
// "--" failed >75% of instances on that task and are excluded from the full-benchmark ranking).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://blendergym.github.io/';
const r3 = (v: number) => Math.round(v * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'blendergym',
  url: `${URL}#leaderboard`,
  feed: URL,
  terms: 'Public leaderboard table published by the BlenderGym authors on blendergym.github.io.',
  headline: 'The leaderboard reports per-task photometric loss, negative CLIP similarity, and Chamfer distance without a combined aggregate, so this is the plain mean of photometric loss (scaled to 10^-2, lower is better) across all five tasks for systems that completed every task.',
  notModels: /^Human$/i,
  aliases: {
    'GPT-4o (2024-08-06)': 'gpt-4o-aug-2024',
    'Claude-3.5-Sonnet (2024-10-22)': 'claude-3-5-sonnet-october-2024',
    'GPT-4-Turbo (2024-04-09)': 'gpt-4-turbo-apr-2024',
    'Claude-3-Haiku (2024-03-07)': 'claude-3-haiku',
    'Gemini-1.5-flash (2024-9)': 'gemini-1-5-flash-sep-2024',
  },
  parts: {
    blendShapePl: { name: 'Blend Shape PL', group: 'Photometric loss (10^-2)', unit: 'score', better: 'lower' },
    placementPl: { name: 'Placement PL', group: 'Photometric loss (10^-2)', unit: 'score', better: 'lower' },
    geometryPl: { name: 'Geometry PL', group: 'Photometric loss (10^-2)', unit: 'score', better: 'lower' },
    lightingPl: { name: 'Lighting PL', group: 'Photometric loss (10^-2)', unit: 'score', better: 'lower' },
    materialPl: { name: 'Material PL', group: 'Photometric loss (10^-2)', unit: 'score', better: 'lower' },
    blendShapeNclip: { name: 'Blend Shape N-CLIP', group: 'Negative CLIP (10^-2)', unit: 'score', better: 'lower' },
    placementNclip: { name: 'Placement N-CLIP', group: 'Negative CLIP (10^-2)', unit: 'score', better: 'lower' },
    geometryNclip: { name: 'Geometry N-CLIP', group: 'Negative CLIP (10^-2)', unit: 'score', better: 'lower' },
    lightingNclip: { name: 'Lighting N-CLIP', group: 'Negative CLIP (10^-2)', unit: 'score', better: 'lower' },
    materialNclip: { name: 'Material N-CLIP', group: 'Negative CLIP (10^-2)', unit: 'score', better: 'lower' },
    blendShapeCd: { name: 'Blend Shape CD', group: 'Chamfer distance', unit: 'score', better: 'lower' },
    placementCd: { name: 'Placement CD', group: 'Chamfer distance', unit: 'score', better: 'lower' },
    geometryCd: { name: 'Geometry CD', group: 'Chamfer distance', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const ts = tables(html);
    const tbl = ts.find((t) => t.length >= 8 && t[0]?.[0]?.text === 'Model' && t[0]?.some((c) => /Blend Shape/i.test(c.text)));
    if (!tbl) throw new Error('BlenderGym leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r.length < 15) continue;
      const rawModel = r[0].text.trim();
      const rawDate = r[1].text.trim();
      if (!rawModel || /^Human$/i.test(rawModel)) continue;

      const vals = r.slice(2, 15).map((c) => num(c.text));
      // Only include systems with complete scores across all 5 tasks (exclude "--" partial-failure runs)
      if (vals.some((v) => v === undefined)) continue;
      const [bsPl, bsNclip, bsCd, plPl, plNclip, plCd, geoPl, geoNclip, geoCd, lightPl, lightNclip, matPl, matNclip] = vals as number[];

      // Blend Shape and Placement PL/N-CLIP are printed in 10^-3 while Geometry, Lighting, and Material are in 10^-2
      const bsPlScaled = r3(bsPl / 10);
      const plPlScaled = r3(plPl / 10);
      const bsNclipScaled = r3(bsNclip / 10);
      const plNclipScaled = r3(plNclip / 10);

      const meanPl = r3((bsPlScaled + plPlScaled + geoPl + lightPl + matPl) / 5);
      const model = rawDate && rawDate !== 'N/A' ? `${rawModel} (${rawDate})` : rawModel;

      rows.push({
        model,
        score: meanPl,
        metrics: {
          blendShapePl: bsPlScaled,
          placementPl: plPlScaled,
          geometryPl: geoPl,
          lightingPl: lightPl,
          materialPl: matPl,
          blendShapeNclip: bsNclipScaled,
          placementNclip: plNclipScaled,
          geometryNclip: geoNclip,
          lightingNclip: lightNclip,
          materialNclip: matNclip,
          blendShapeCd: bsCd,
          placementCd: plCd,
          geometryCd: geoCd,
        },
      });
    }
    if (rows.length < 6) throw new Error(`Expected at least 6 complete BlenderGym rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
