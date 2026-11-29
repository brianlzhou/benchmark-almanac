// T2I-CompBench: A Comprehensive Benchmark for Open-world Compositional Text-to-Image Generation (NeurIPS 2023, arXiv:2307.06350).
// Reads Table XIII (benchmarking across Color, Shape, Texture, 2D-Spatial, 3D-Spatial, Numeracy, Non-Spatial, and Complex) via paperHtml.
// Headline is the unweighted mean across the six original T2I-CompBench core metrics (Color, Shape, Texture, 2D-Spatial, Non-Spatial CLIP, and Complex 3-in-1), scaled to percentage points.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2307.06350';

const board: Leaderboard = {
  benchmark: 't2i-compbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2307.06350',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean score (%) across the six core T2I-CompBench compositional categories (Color, Shape, Texture, 2D-Spatial, Non-Spatial, and Complex, Table XIII).',
  parts: {
    color: { name: 'Color (BLIP-VQA)', group: 'Attribute binding', unit: '%' },
    shape: { name: 'Shape (BLIP-VQA)', group: 'Attribute binding', unit: '%' },
    texture: { name: 'Texture (BLIP-VQA)', group: 'Attribute binding', unit: '%' },
    spatial2d: { name: '2D spatial (UniDet)', group: 'Spatial', unit: '%' },
    spatial3d: { name: '3D spatial (UniDet)', group: 'Spatial', unit: '%' },
    numeracy: { name: 'Numeracy (UniDet)', group: 'Object relations', unit: '%' },
    nonSpatialClip: { name: 'Non-spatial (CLIP)', group: 'Object relations', unit: '%' },
    complex3in1: { name: 'Complex (3-in-1)', group: 'Complex', unit: '%' },
    nonSpatialGpt4v: { name: 'Non-spatial (GPT-4V)', group: 'MLLM judge', unit: '%' },
    complexGpt4v: { name: 'Complex (GPT-4V)', group: 'MLLM judge', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Benchmarking on all categories with proposed metrics/i.test(f));
    if (!fig) throw new Error('T2I-CompBench Table XIII missing');

    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 13 || /^Model$/i.test(c[0]) || /^B-VQA$/i.test(c[1])) continue;
      const model = c[0]
        .replace(/\[\s*\d+\s*\]/g, '')
        .replace(/\\alpha/g, '')
        .replace(/Pixart-\s*α\s*-ft/i, 'PixArt-Alpha-ft')
        .replace(/·/g, '-')
        .replace(/\s*\(ours\)\s*/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      const color = num(c[1]);
      const shape = num(c[2]);
      const texture = num(c[3]);
      const s2d = num(c[4]);
      const s3d = num(c[5]);
      const numer = num(c[6]);
      const nsClip = num(c[7]);
      const nsGpt = num(c[8]);
      const c3in1 = num(c[10]);
      const cGpt = num(c[11]);
      if (!model || color === undefined || shape === undefined || texture === undefined || s2d === undefined || nsClip === undefined || c3in1 === undefined) {
        continue;
      }
      const pct = (v: number) => Math.round(v * 10000) / 100;
      const core = [color, shape, texture, s2d, nsClip, c3in1];
      const mean = pct(core.reduce((a, b) => a + b, 0) / core.length);
      const metrics: Record<string, number> = {
        color: pct(color),
        shape: pct(shape),
        texture: pct(texture),
        spatial2d: pct(s2d),
        nonSpatialClip: pct(nsClip),
        complex3in1: pct(c3in1),
      };
      if (s3d !== undefined) metrics.spatial3d = pct(s3d);
      if (numer !== undefined) metrics.numeracy = pct(numer);
      if (nsGpt !== undefined) metrics.nonSpatialGpt4v = pct(nsGpt);
      if (cGpt !== undefined) metrics.complexGpt4v = pct(cGpt);
      rows.push({ model, score: mean, metrics });
    }
    if (rows.length < 10) throw new Error(`T2I-CompBench expected at least 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
