// RefSpatial-Bench (BAAI RoboRefer, arXiv 2506.04308), read from the official arXiv HTML paper (Table 2).
// Headline score is mean mask-hit accuracy (%) across Location and Placement (matching Table 6: 2B-RFT = 53.00%);
// Location, Placement and Unseen subsets are all kept as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const PAPER = 'https://arxiv.org/abs/2506.04308';
const FEED = 'https://arxiv.org/html/2506.04308';

const r2 = (n: number) => Math.round(n * 100) / 100;

const board: Leaderboard = {
  benchmark: 'refspatial-bench',
  url: PAPER,
  feed: FEED,
  static: 'paper',
  headline: 'Mean mask-hit accuracy across the Location and Placement subsets.',
  terms: 'Published paper results from RoboRefer / RefSpatial-Bench (BAAI, arXiv 2506.04308). The almanac credits and links the paper.',
  parts: {
    location: { name: 'Location' },
    placement: { name: 'Placement' },
    unseen: { name: 'Unseen' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const allTables = await paperTables(FEED);
    const tbl = allTables.find((t) =>
      t.some((r) => /RefSpatial-Bench\s*-L\./i.test(r[0]?.text ?? '')),
    );
    if (!tbl || tbl.length < 5) throw new Error('RefSpatial-Bench Table 2 missing');

    const modelHeaders = (tbl[1] ?? []).map((c) => c.text.replace(/\s*\[\s*\d+\s*\]\s*/g, '').trim());
    if (modelHeaders.length < 5) throw new Error('RefSpatial-Bench model headers missing');

    const findRow = (pat: RegExp) =>
      tbl.find((r) => pat.test((r[0]?.text ?? '').trim()));
    const rowL = findRow(/^RefSpatial-Bench\s*-L\./i);
    const rowP = findRow(/^RefSpatial-Bench\s*-P\./i);
    const rowU = findRow(/^RefSpatial-Bench\s*-U\./i);
    if (!rowL || !rowP || !rowU) throw new Error('RefSpatial-Bench L/P/U rows missing');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < modelHeaders.length; i++) {
      const rawName = modelHeaders[i];
      const loc = num(rowL[i + 1]?.text);
      const pla = num(rowP[i + 1]?.text);
      const uns = num(rowU[i + 1]?.text);
      if (!rawName || loc == null || pla == null || uns == null) continue;
      const model = /^\d+B-(?:SFT|RFT)$/i.test(rawName) ? `RoboRefer-${rawName}` : rawName;
      const score = r2((loc + pla) / 2);
      rows.push({
        model,
        score,
        metrics: { location: loc, placement: pla, unseen: uns },
      });
    }
    if (!rows.length) throw new Error('RefSpatial-Bench parsed 0 rows');
    return rows;
  },
};

export default board;
