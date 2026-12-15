// The source reports no overall score. The headline is the plain mean of the 10 understanding discipline parts, computed by this importer.
// SciTS evaluates scientific time series understanding and generation across 43 tasks in 12 disciplines.
// Table 3 reports average F1 or MCQ accuracy (%) across 10 understanding disciplines plus average task rank (AvgRk) for 10 full-coverage model runs (omitting 4 models with partial completion fractions).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2510.03255';
const r2 = (v: number) => Math.round(v * 100) / 100;

const DISC: [string, string][] = [
  ['astronomy', 'Astronomy'],
  ['bioacoustics', 'Bioacoustics'],
  ['earthScience', 'Earth Science'],
  ['economics', 'Economics'],
  ['meteorology', 'Meteorology'],
  ['manufacturing', 'Manufacturing'],
  ['neuroscience', 'Neuroscience'],
  ['physiology', 'Physiology'],
  ['radar', 'Radar'],
  ['urbanism', 'Urbanism'],
];

const board: Leaderboard = {
  benchmark: 'scits',
  static: 'paper',
  url: 'https://arxiv.org/abs/2510.03255',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2510.03255 with robots.txt allowing HTML access.',
  headline: 'Table 3 reports average F1 or MCQ accuracy (%) separately for 10 scientific understanding disciplines without an overall percentage, so this is the plain mean across all 10 disciplines for models with complete coverage.',
  parts: Object.fromEntries(DISC.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  stats: {
    avgRank: { name: 'Average task rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Astron.' && g[0]?.[2] === 'Bioacous.' && g[0]?.[11] === 'AvgRk');
    if (!t) throw new Error('SciTS Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let setting = 'Text';
    for (const r of t.slice(1)) {
      const banner = (r[1] ?? '').trim();
      if (/^Large Language Models/i.test(banner)) { setting = 'Text'; continue; }
      if (/^Multimodal Large Language Models/i.test(banner)) { setting = 'Text + Image'; continue; }
      if (/^Time Series Models/i.test(banner)) { setting = 'Time Series'; continue; }
      const rawModel = (r[0] ?? '').trim();
      if (!rawModel) continue;
      let model = rawModel.replace(/\s*\(Ours\)$/i, '').trim();
      if (/^Gemini\s*2\.5-Flash$/i.test(model)) model = 'Gemini 2.5 Flash (snapshot unspecified)';
      const vals: number[] = [];
      let incomplete = false;
      for (let i = 0; i < DISC.length; i++) {
        const cell = (r[i + 1] ?? '').trim();
        if (cell.includes('/')) { incomplete = true; break; }
        const v = num(cell);
        if (v === undefined) { incomplete = true; break; }
        vals.push(v);
      }
      if (incomplete) continue;
      const metrics: Record<string, number> = {};
      DISC.forEach(([k], i) => { metrics[k] = vals[i]; });
      const avgRank = num(r[11]);
      if (avgRank !== undefined) metrics.avgRank = avgRank;
      rows.push({
        model,
        setting,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
