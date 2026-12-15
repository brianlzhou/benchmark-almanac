// MatQnA evaluates multimodal LLMs on 2,219 objective materials characterization questions across 10 analytical techniques.
// Table 2 reports Overall accuracy and per-technique accuracy (converted from fractions to %) for 5 models.
// Note that Table 2 labels the Qwen model Qwen2.5 VL 72B whereas the introduction says 32B, so this importer preserves the Table 2 label verbatim without aliasing it to a specific size.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.11335v1';
const r1 = (v: number) => Math.round(v * 10) / 10;

const TECHNIQUES: [string, string][] = [
  ['AFM', 'AFM'],
  ['DSC', 'DSC'],
  ['FTIR', 'FTIR'],
  ['RAMAN', 'RAMAN'],
  ['SEM', 'SEM'],
  ['TEM', 'TEM'],
  ['TGA', 'TGA'],
  ['XAFS', 'XAFS'],
  ['XPS', 'XPS'],
  ['XRD', 'XRD'],
];

const board: Leaderboard = {
  benchmark: 'matqna',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.11335',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2509.11335 with robots.txt allowing HTML access.',
  parts: Object.fromEntries(TECHNIQUES.map(([k, name]) => [k.toLowerCase(), { name, unit: '%', better: 'higher' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Category' && g.some((r) => r[0] === 'AFM') && g.some((r) => r[0] === 'Overall'));
    if (!t) throw new Error('MatQnA Table 2 not found');

    const rOverall = t.find((r) => r[0] === 'Overall')!;
    const rows: LeaderboardRow[] = [];
    for (let col = 1; col < t[0].length; col++) {
      let model = (t[0][col] ?? '').trim();
      const overall = num(rOverall[col]);
      if (!model || overall === undefined) continue;
      if (/^Qwen2\.5 VL 72B$/i.test(model)) {
        model = 'Qwen2.5 VL 72B (size inconsistent in paper)';
      } else if (/^Gemini[- ]2\.5[- ]Flash$/i.test(model)) {
        model = 'Gemini 2.5 Flash (snapshot unspecified)';
      }
      const metrics: Record<string, number> = {};
      for (const [tech] of TECHNIQUES) {
        const row = t.find((r) => r[0] === tech);
        const v = num(row?.[col]);
        if (v !== undefined) metrics[tech.toLowerCase()] = r1(v * 100);
      }
      rows.push({
        model,
        score: r1(overall * 100),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
