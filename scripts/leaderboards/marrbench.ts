// MarrBench (HKUST and Zhejiang University): image-free re-execution visual programming benchmark.
// Parses window.MARRBENCH_DATA from data/benchmark.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://ocean-mind-lab.github.io/projects/marrbench/';

interface MarrData {
  updated?: string;
  metrics?: { id: string; label: string }[];
  models?: {
    name?: string;
    think?: string;
    overall?: number;
    ci?: [number, number];
    gap?: number;
    family?: Record<string, number>;
  }[];
}

const board: Leaderboard = {
  benchmark: 'marrbench',
  url: PAGE,
  feed: `${PAGE}data/benchmark.js`,
  terms: 'Public static GitHub Pages leaderboard published by OceanMind Lab (HKUST and Zhejiang University); robots.txt allows /.',
  stats: {
    gap: { name: 'Image-free gap', unit: 'score', note: 'Score drop between image-access and image-free re-execution.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const src = html.match(/<script[^>]*src="(data\/benchmark\.js[^"]*)"/i)?.[1] ?? 'data/benchmark.js';
    const js = await fetchText(new URL(src, PAGE).href);
    const at = js.indexOf('window.MARRBENCH_DATA =');
    if (at < 0) throw new Error('MarrBench MARRBENCH_DATA not found');
    const data = jsLiteral<MarrData>(js, js.indexOf('{', at));
    const date = data.updated && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) ? data.updated : undefined;
    const parts: Record<string, { name: string; group: string; unit: 'score' }> = {};
    for (const m of data.metrics ?? []) {
      if (m.id !== 'overall' && m.label) parts[m.id] = { name: m.label, group: 'Vision family', unit: 'score' };
    }
    if (Object.keys(parts).length) board.parts = parts;
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      const rawModel = m.name?.trim();
      const score = m.overall;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (m.family) {
        for (const [k, v] of Object.entries(m.family)) {
          if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = v;
        }
      }
      if (typeof m.gap === 'number' && Number.isFinite(m.gap)) metrics.gap = m.gap;
      const low = Array.isArray(m.ci) && typeof m.ci[0] === 'number' ? m.ci[0] : undefined;
      const high = Array.isArray(m.ci) && typeof m.ci[1] === 'number' ? m.ci[1] : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        ...(m.think ? { setting: `thinking: ${m.think}` } : {}),
        ...(date ? { date } : {}),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`MarrBench has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
