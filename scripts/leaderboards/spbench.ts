// SPBench (arXiv:2510.08531, Table 1): spatial reasoning benchmark covering single-image (SPBench-SI)
// and multi-view (SPBench-MV) tasks, reporting unweighted mean accuracy (%) across SPBench-SI and SPBench-MV.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2510.08531';
const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^Gemini-2\.0-Flash$/i.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'spbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2510.08531',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean accuracy (%) across SPBench-SI (single-image) and SPBench-MV (multi-view) from Table 1.',
  parts: {
    spbenchSi: 'SPBench-SI Avg',
    spbenchMv: 'SPBench-MV Avg',
    siNq: 'SPBench-SI Numerical',
    siMcq: 'SPBench-SI Multiple-Choice',
    mvNq: 'SPBench-MV Numerical',
    mvMcq: 'SPBench-MV Multiple-Choice',
  },
  aliases: {
    'InternVL-2.5-4B': 'internvl2-5-4b',
    'InternVL-2.5-8B': 'internvl2-5-8b',
    'Kimi-VL-A3B': 'kimi-vl-a3b-instruct',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 16 && t[0]?.length === 11 && t[0]?.[0] === 'Model' && /SPBench-SI/i.test(t[0]?.[4] ?? '') && /SPBench-MV/i.test(t[0]?.[7] ?? ''),
    );
    if (!tbl) throw new Error('SPBench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r[0] === r[1]) continue;
      const model = cleanModel(r[0] ?? '');
      if (!model || /^Improvement$/i.test(model)) continue;
      const siNq = num(r[4]);
      const siMcq = num(r[5]);
      const siAvg = num(r[6]);
      const mvNq = num(r[7]);
      const mvMcq = num(r[8]);
      const mvAvg = num(r[9]);
      if (siAvg === undefined || mvAvg === undefined) continue;
      const metrics: Record<string, number> = { spbenchSi: siAvg, spbenchMv: mvAvg };
      if (siNq !== undefined) metrics.siNq = siNq;
      if (siMcq !== undefined) metrics.siMcq = siMcq;
      if (mvNq !== undefined) metrics.mvNq = mvNq;
      if (mvMcq !== undefined) metrics.mvMcq = mvMcq;
      rows.push({
        model,
        score: r2((siAvg + mvAvg) / 2),
        metrics,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
