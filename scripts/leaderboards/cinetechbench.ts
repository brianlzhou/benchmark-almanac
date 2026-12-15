// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// CineTechBench evaluates cinematographic technique understanding across static shots (Table 1) and camera movement (Table 2).
// Two models that appear in only one of the two tables (Kimi-VL and LLaVA-NeXT-Video) are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.15145';
const r2 = (v: number) => Math.round(v * 100) / 100;

function canonModel(raw: string, params: string): { key: string; name: string } {
  let clean = raw.replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').trim();
  const p = params.trim();
  if (/^Doubao-v1\.5-vision-pro$/i.test(clean)) clean = 'Doubao-1.5-vision-pro';
  if (/^gemma3-it$/i.test(clean)) clean = 'Gemma3-it';
  if (/^Llama-3\.2$/i.test(clean)) clean = 'Llama-3.2-Vision';
  if (/^MinCPM-V-2\.6$/i.test(clean)) clean = 'MiniCPM-V-2.6';
  if (/^Gemini-2\.0-Flash$/i.test(clean)) clean = 'Gemini 2.0 Flash (snapshot unspecified)';
  const withSize = p && p !== '-' && !clean.toLowerCase().includes(p.toLowerCase()) ? `${clean}-${p}` : clean;
  return { key: withSize.toLowerCase(), name: withSize };
}

const board: Leaderboard = {
  benchmark: 'cinetechbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.15145',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.15145 with robots.txt allowing HTML access.',
  aliases: {
    'Gemma3-it-4B': 'gemma-3-4b',
    'Llama-3.2-Vision-11B': 'llama-3-2-11b',
    'MiniCPM-V-2.6-8B': 'minicpm-v-2-6',
    'Phi3.5-4B': 'phi-3-5-vision-instruct',
  },
  headline: 'The paper reports static shot understanding (Table 1) and camera movement understanding (Table 2) separately without a combined average, so this is the plain mean of both overall accuracies.',
  parts: {
    staticOverall: { name: 'Static QA overall', unit: '%', better: 'higher' },
    motionOverall: { name: 'Camera movement QA overall', unit: '%', better: 'higher' },
    scale: { name: 'Scale', group: 'Static', unit: '%', better: 'higher' },
    angle: { name: 'Angle', group: 'Static', unit: '%', better: 'higher' },
    composition: { name: 'Composition', group: 'Static', unit: '%', better: 'higher' },
    color: { name: 'Color', group: 'Static', unit: '%', better: 'higher' },
    lighting: { name: 'Lighting', group: 'Static', unit: '%', better: 'higher' },
    focalLength: { name: 'Focal length', group: 'Static', unit: '%', better: 'higher' },
    motionStatic: { name: 'Static camera', group: 'Movement', unit: '%', better: 'higher' },
    translation: { name: 'Translation', group: 'Movement', unit: '%', better: 'higher' },
    rotation: { name: 'Rotation', group: 'Movement', unit: '%', better: 'higher' },
    zoom: { name: 'Zoom', group: 'Movement', unit: '%', better: 'higher' },
    combined: { name: 'Combined movement', group: 'Movement', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t1 = ts.find((g) => g[0]?.[0] === 'MLLMs' && g[0]?.[2] === 'Overall' && g[0]?.[3] === 'Scale');
    const t2 = ts.find((g) => g[0]?.[0] === 'MLLMs' && g[0]?.[3] === 'Overall' && g[0]?.[4] === 'Static');
    if (!t1 || !t2) throw new Error('CineTechBench Table 1 or Table 2 not found');

    const staticMap = new Map<string, { name: string; overall: number; parts: Record<string, number> }>();
    for (const r of t1.slice(1)) {
      const overall = num(r[2]);
      if (!r[0] || overall === undefined) continue;
      const { key, name } = canonModel(r[0], r[1] ?? '');
      const parts: Record<string, number> = { staticOverall: overall };
      const keys = ['scale', 'angle', 'composition', 'color', 'lighting', 'focalLength'];
      keys.forEach((k, i) => { const v = num(r[i + 3]); if (v !== undefined) parts[k] = v; });
      staticMap.set(key, { name, overall, parts });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.slice(1)) {
      const overall = num(r[3]);
      if (!r[0] || overall === undefined) continue;
      const { key } = canonModel(r[0], r[1] ?? '');
      const s = staticMap.get(key);
      if (!s) continue;
      const metrics: Record<string, number> = { ...s.parts, motionOverall: overall };
      const keys = ['motionStatic', 'translation', 'rotation', 'zoom', 'combined'];
      keys.forEach((k, i) => { const v = num(r[i + 4]); if (v !== undefined) metrics[k] = v; });
      rows.push({
        model: s.name,
        score: r2((s.overall + overall) / 2),
        metrics,
      });
    }
    return checked(rows, 16);
  },
};

export default board;
