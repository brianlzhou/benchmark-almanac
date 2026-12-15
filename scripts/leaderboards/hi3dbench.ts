// Hi3DBench evaluates 3D object generation quality with Hi3DEval across geometry, texture, and alignment dimensions.
// Reads leaderboards/object_hi3deval.csv from 3DTopia/3DGen-Leaderboard, keeping the Image-to-3D track so all entries share one task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/3DTopia/3DGen-Leaderboard';
const FEED = `${SPACE}/raw/main/leaderboards/object_hi3deval.csv`;

const PARTS: [string, string, string][] = [
  ['Geometry Plausibility', 'geometryPlausibility', 'Geometry Plausibility'],
  ['Geometry Details', 'geometryDetails', 'Geometry Details'],
  ['Texture Quality', 'textureQuality', 'Texture Quality'],
  ['Geo.-Tex. Coherence', 'geoTexCoherence', 'Geometry-Texture Coherence'],
  ['Prompt-3D Alignment', 'prompt3dAlignment', 'Prompt-3D Alignment'],
];

const board: Leaderboard = {
  benchmark: 'hi3dbench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Overall Hi3DEval score on the Image-to-3D track, summing five geometry, texture, and alignment subscores.',
  parts: Object.fromEntries(PARTS.map(([, key, name]) => [key, { name, group: 'Dimension' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      if ((r.Task ?? '').trim() !== 'Image-to-3D') continue;
      const name = (r.Method ?? '').trim();
      const score = Number(r.Overall);
      if (!name || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = round(v, 4);
      }
      rows.push({
        model: name,
        score: round(score, 4),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Hi3DBench Image-to-3D row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
