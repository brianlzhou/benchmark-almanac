// FLEURS evaluates multilingual speech recognition and speech identification across 102 languages built on FLoRes-101 sentences.
// Reads the 102-language ASR Character Error Rate (CER %, lower is better) table from the arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2205.12446';

const board: Leaderboard = {
  benchmark: 'fleurs',
  url: 'https://arxiv.org/abs/2205.12446',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Average ASR Character Error Rate (CER %, lower is better) across all 102 languages from Table 2, with seven regional language-group averages in parts.',
  parts: {
    we: 'Western Europe (25 langs)',
    ee: 'Eastern Europe (16 langs)',
    cmn: 'Central Asia and Middle East (12 langs)',
    ssa: 'Sub-Saharan Africa (20 langs)',
    sa: 'South Asia (14 langs)',
    sea: 'South-East Asia (11 langs)',
    cjk: 'CJK (4 langs)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.includes('Avg.') && t.some((r) => /Speech recognition CER/i.test(r[0] ?? '')),
    );
    if (!table) throw new Error('FLEURS ASR CER table missing');
    const keys = ['we', 'ee', 'cmn', 'ssa', 'sa', 'sea', 'cjk'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(3)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[8]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 2);
  },
};

export default board;
