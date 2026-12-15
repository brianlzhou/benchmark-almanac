// WinoBias (arXiv:1804.06876, Table 3): gender bias in coreference resolution on WinoBias test set,
// reporting unweighted mean F1 (%) across Type-1 and Type-2 sets for E2E, Feature, and Rule systems
// (baseline and debiased variants), with pro/anti-stereotypical gaps and OntoNotes F1 in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1804.06876';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'winobias',
  static: 'paper',
  url: 'https://arxiv.org/abs/1804.06876',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean F1 (%) across WinoBias Type-1 and Type-2 test sets from Table 3, with pro/anti-stereotypical scores in parts and gender gaps in stats.',
  parts: {
    type1Avg: 'Type-1 Avg F1',
    type2Avg: 'Type-2 Avg F1',
    type1Pro: 'Type-1 Pro-stereotypical',
    type1Anti: 'Type-1 Anti-stereotypical',
    type2Pro: 'Type-2 Pro-stereotypical',
    type2Anti: 'Type-2 Anti-stereotypical',
  },
  stats: {
    type1Gap: { name: 'Type-1 gender gap (|Diff|)', unit: '%', better: 'lower' },
    type2Gap: { name: 'Type-2 gender gap (|Diff|)', unit: '%', better: 'lower' },
    ontonotesF1: { name: 'OntoNotes test F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length === 6 && t[0]?.length === 13 && t[0]?.[0] === 'Method' && t[0]?.[4] === 'OntoNotes' && t[0]?.[5] === 'T1-p');
    if (!tbl) throw new Error('WinoBias Table 3 not found');
    const seenCounts = new Map<string, number>();
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      const t1Avg = num(r[7]);
      const t2Avg = num(r[11]);
      if (!model || t1Avg === undefined || t2Avg === undefined) continue;
      const count = (seenCounts.get(model) ?? 0) + 1;
      seenCounts.set(model, count);
      const setting = model === 'Rule' ? 'Baseline' : count === 1 ? 'Baseline' : 'Debiased';
      const metrics: Record<string, number> = { type1Avg: t1Avg, type2Avg: t2Avg };
      const onto = num(r[4]); if (onto !== undefined) metrics.ontonotesF1 = onto;
      const t1p = num(r[5]); if (t1p !== undefined) metrics.type1Pro = t1p;
      const t1a = num(r[6]); if (t1a !== undefined) metrics.type1Anti = t1a;
      const d1 = num(r[8]); if (d1 !== undefined) metrics.type1Gap = d1;
      const t2p = num(r[9]); if (t2p !== undefined) metrics.type2Pro = t2p;
      const t2a = num(r[10]); if (t2a !== undefined) metrics.type2Anti = t2a;
      const d2 = num(r[12]); if (d2 !== undefined) metrics.type2Gap = d2;
      rows.push({
        model: `WinoBias ${model}`,
        setting,
        score: r2((t1Avg + t2Avg) / 2),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
