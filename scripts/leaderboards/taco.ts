// TACO: Topics in Algorithmic Code Generation Dataset (BAAI, arXiv:2312.14852).
// Reads Table 5 (pass@1, pass@10, and pass@100 across five difficulty levels of 200 test problems each) via paperHtml.
// Headline is unweighted mean pass@1 (%) across all five equal-sized difficulty levels (1,000 test problems total).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2312.14852';

const board: Leaderboard = {
  benchmark: 'taco',
  static: 'paper',
  url: 'https://arxiv.org/abs/2312.14852',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean pass@1 (%) across all five TACO test difficulty levels (200 problems each, 1,000 total, Table 5).',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty (pass@1)', unit: '%' },
    medium: { name: 'Medium', group: 'Difficulty (pass@1)', unit: '%' },
    mediumHard: { name: 'Medium-Hard', group: 'Difficulty (pass@1)', unit: '%' },
    hard: { name: 'Hard', group: 'Difficulty (pass@1)', unit: '%' },
    veryHard: { name: 'Very Hard', group: 'Difficulty (pass@1)', unit: '%' },
  },
  stats: {
    passAt10: { name: 'pass@10', unit: '%', better: 'higher', note: 'Mean pass@10 across all five difficulty levels.' },
    passAt100: { name: 'pass@100', unit: '%', better: 'higher', note: 'Mean pass@100 across all five difficulty levels.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Performances of code generations on TACO coding problems/i.test(f));
    if (!fig) throw new Error('TACO Table 5 missing');

    const levelMap: Record<string, string> = {
      easy: 'easy',
      medium: 'medium',
      medium_hard: 'mediumHard',
      hard: 'hard',
      very_hard: 'veryHard',
    };

    const byModel = new Map<string, { p1: Record<string, number>; p10: number[]; p100: number[] }>();
    let currentModel = '';

    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 5 || /^Model Name$/i.test(c[0])) continue;
      // First row of each model has 6 cells [model, level, temp, p1, p10, p100]; subsequent rows have 5 cells [level, temp, p1, p10, p100]
      let off = 0;
      if (c.length >= 6) {
        currentModel = c[0].trim();
        off = 1;
      }
      const level = c[off].trim().toLowerCase();
      const key = levelMap[level];
      if (!currentModel || !key) continue;
      let rec = byModel.get(currentModel);
      if (!rec) {
        rec = { p1: {}, p10: [], p100: [] };
        byModel.set(currentModel, rec);
      }
      const p1 = num(c[off + 2]);
      const p10 = num(c[off + 3]);
      const p100 = num(c[off + 4]);
      if (p1 !== undefined) rec.p1[key] = p1;
      if (p10 !== undefined) rec.p10.push(p10);
      if (p100 !== undefined) rec.p100.push(p100);
    }

    const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100;
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const vals = Object.values(rec.p1);
      if (vals.length !== 5) continue;
      const metrics: Record<string, number> = { ...rec.p1 };
      if (rec.p10.length === 5) metrics.passAt10 = avg(rec.p10);
      if (rec.p100.length === 5) metrics.passAt100 = avg(rec.p100);
      rows.push({ model, score: avg(vals), metrics });
    }
    if (rows.length < 5) throw new Error(`TACO expected 5 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
