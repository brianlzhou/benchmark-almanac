// The source reports no overall safety score. The headline is the plain mean of the 4 safety categories, computed by this importer.
// LongCat safety evaluation (Meituan) measures safe response rates (%) across Harmful, Criminal, Misinformation and Privacy risk categories.
// Table 3 of the benchmark-introducing LongCat-Flash Technical Report reports safe response rates across all four categories for 6 models (omitting Gemini2.5 Flash which has no safety rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.01322';
const r2 = (v: number) => Math.round(v * 100) / 100;

const CATS: [string, string, string][] = [
  ['harmful', 'Harmful', 'Harmful'],
  ['criminal', 'Criminal', 'Criminal'],
  ['misinformation', 'Misinformation', 'Misinformation'],
  ['privacy', 'Privacy', 'Privacy'],
];

const board: Leaderboard = {
  benchmark: 'longcat-safety-meituan',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.01322',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2509.01322 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3 MoE-2507': 'qwen3-235b-a22b-instruct-jul-2025',
    'Claude4 Sonnet': 'claude-sonnet-4',
    'LongCat-Flash': 'longcat-flash-chat',
  },
  headline: 'Table 3 reports safe response percentages separately for Harmful, Criminal, Misinformation and Privacy without an overall safety average, so this is the plain mean across all four categories.',
  parts: Object.fromEntries(CATS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Benchmark' && g.some((r) => r[0] === 'Harmful') && g.some((r) => r[0] === 'Privacy'));
    if (!t) throw new Error('LongCat-Flash Table 3 safety rows not found');

    const header = t[0];
    const byCat = new Map<string, string[]>();
    for (const r of t) {
      const label = (r[0] ?? '').trim();
      if (CATS.some(([, , match]) => match === label)) byCat.set(label, r);
    }

    const rows: LeaderboardRow[] = [];
    for (let col = 1; col < header.length; col++) {
      let model = (header[col] ?? '').trim();
      if (!model) continue;
      if (/^Kimi-K2$/i.test(model)) model = 'Kimi-K2 (snapshot unspecified)';
      const vals: number[] = [];
      let complete = true;
      for (const [, , match] of CATS) {
        const v = num(byCat.get(match)?.[col]);
        if (v === undefined) { complete = false; break; }
        vals.push(v);
      }
      if (!complete) continue;
      const metrics: Record<string, number> = {};
      CATS.forEach(([k], i) => { metrics[k] = vals[i]; });
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
