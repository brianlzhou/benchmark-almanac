// Dream-Folding-Bench (Google and University of Maryland, arXiv:2612.05675): coding agents predict all-atom 3D
// protein structures on 53 CASP16 targets (75 evaluation units) without auxiliary neural networks. Table 1 ranks
// 12 frontier coding agents by open-book GDT_TS alongside closed-book GDT_TS, TM-score, lDDT and average GDT_TS.
// The three CASP16 neural predictor reference rows (Yang-Server, AlphaFold 3, ColabFold) are skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.05675';

const firstNum = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
};

const trailingTrials = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const m = s.match(/±[^0-9]*\d+(?:\.\d+)?\s+(\d+)\s*$/);
  return m ? Number(m[1]) : undefined;
};

const board: Leaderboard = {
  benchmark: 'dream-folding-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.05675',
  feed: `${FEED} (Table 1, Open-book GDT_TS)`,
  terms: 'arXiv HTML rendering of the Dream-Folding-Bench paper, published by the authors on arXiv.',
  parts: {
    closedBook: { name: 'Closed-book GDT_TS', group: 'Setting', unit: 'score' },
    average: { name: 'Average GDT_TS', group: 'Setting', unit: 'score' },
  },
  stats: {
    openBookTM: { name: 'Open-book TM-score', unit: 'score', better: 'higher' },
    openBookLddt: { name: 'Open-book lDDT', unit: 'score', better: 'higher' },
    closedBookTM: { name: 'Closed-book TM-score', unit: 'score', better: 'higher' },
    closedBookLddt: { name: 'Closed-book lDDT', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const allTables = tables(html);
    const main = allTables.find(
      (t) =>
        t.length >= 14 &&
        t.some((r) => r.some((c) => c.text.includes('Agent harness')) && r.some((c) => c.text.includes('GDT_TS'))),
    );
    if (!main) throw new Error('Dream-Folding-Bench Table 1 not found');

    const headIdx = main.findIndex((r) => r[0]?.text === 'Rank' && r[1]?.text === 'Model');
    if (headIdx < 0) throw new Error('Dream-Folding-Bench Table 1 header row missing');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(headIdx + 1)) {
      const rank = num(r[0]?.text);
      const rawModel = r[1]?.text.replace(/[†*‡]+/g, '').trim();
      const harness = r[2]?.text.trim();
      // Skip non-ranked CASP16 neural predictor reference baselines (Yang-Server, AlphaFold 3, ColabFold)
      if (rank === undefined || !rawModel || /CASP16 predictor/i.test(harness ?? '')) continue;

      const closedGdt = firstNum(r[3]?.text);
      const closedTm = firstNum(r[4]?.text);
      const closedLddt = firstNum(r[5]?.text);
      const openGdt = firstNum(r[6]?.text);
      const openTm = firstNum(r[7]?.text);
      const openLddt = firstNum(r[8]?.text);
      const avgGdt = firstNum(r[9]?.text);
      if (openGdt === undefined) continue;

      const trials = trailingTrials(r[6]?.text);
      const metrics: Record<string, number> = {};
      if (closedGdt !== undefined) metrics.closedBook = closedGdt;
      if (avgGdt !== undefined) metrics.average = avgGdt;
      if (openTm !== undefined) metrics.openBookTM = openTm;
      if (openLddt !== undefined) metrics.openBookLddt = openLddt;
      if (closedTm !== undefined) metrics.closedBookTM = closedTm;
      if (closedLddt !== undefined) metrics.closedBookLddt = closedLddt;

      rows.push({
        model: rawModel,
        harness: harness || undefined,
        score: openGdt,
        trials,
        date: '2026-12-03',
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`Dream-Folding-Bench Table 1 returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
