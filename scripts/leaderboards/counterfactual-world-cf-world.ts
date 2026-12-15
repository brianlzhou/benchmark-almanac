import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://jylei16.github.io/CF-World.github.io/';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'counterfactual-world-cf-world',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official CF-World project leaderboard (arXiv:2606.24548).',
  headline: 'Plausibility Retention Rate (PRR, %) under Gemini-3-Pro judge on CF-World counterfactual image generation from the official project page, with L1/L2/L3 levels, RRR, and Qwen3-VL-235B judge scores in stats.',
  parts: {
    l1: 'L1 (Gemini-3-Pro judge)',
    l2: 'L2 (Gemini-3-Pro judge)',
    l3: 'L3 (Gemini-3-Pro judge)',
  },
  stats: {
    rrrGemini: { name: 'Reasoning Retention Rate RRR (Gemini-3-Pro judge)', unit: '%', better: 'higher' },
    prrQwen: { name: 'Plausibility Retention Rate PRR (Qwen3-VL-235B judge)', unit: '%', better: 'higher' },
    rrrQwen: { name: 'Reasoning Retention Rate RRR (Qwen3-VL-235B judge)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(g[0]?.[0] ?? '') && /Qwen3-VL-235B/i.test(g[0]?.[1] ?? '') && /Gemini-3-Pro/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('counterfactual-world-cf-world: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 11) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const prrG = firstNum(r[9]);
      if (prrG === undefined) continue;
      const metrics: Record<string, number> = {};
      const l1 = firstNum(r[6]); if (l1 !== undefined) metrics.l1 = pct(l1);
      const l2 = firstNum(r[7]); if (l2 !== undefined) metrics.l2 = pct(l2);
      const l3 = firstNum(r[8]); if (l3 !== undefined) metrics.l3 = pct(l3);
      const rrrG = firstNum(r[10]); if (rrrG !== undefined) metrics.rrrGemini = pct(rrrG);
      const prrQ = firstNum(r[4]); if (prrQ !== undefined) metrics.prrQwen = pct(prrQ);
      const rrrQ = firstNum(r[5]); if (rrrQ !== undefined) metrics.rrrQwen = pct(rrrQ);
      rows.push({ model, score: pct(prrG), metrics });
    }
    if (rows.length < 10) throw new Error(`counterfactual-world-cf-world: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
