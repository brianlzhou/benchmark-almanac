// TTSDS2 (arXiv:2506.19441, Table 7): Text-to-Speech Distribution Score v2 across 20 open-source
// TTS systems, with human listening test MOS, CMOS, and SMOS scores in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2506.19441';
const leadNum = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);

const board: Leaderboard = {
  benchmark: 'ttsds2',
  static: 'paper',
  url: 'https://arxiv.org/abs/2506.19441',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall TTSDS2 objective distribution score (0 to 100, higher is better) across 20 TTS systems, with listening-test MOS, CMOS, and SMOS in stats.',
  stats: {
    mos: { name: 'Mean Opinion Score (MOS)', unit: 'score', better: 'higher' },
    cmos: { name: 'Comparative MOS (CMOS)', unit: 'score', better: 'higher' },
    smos: { name: 'Speaker Similarity MOS (SMOS)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 20 && t[0]?.[0] === 'System' && t[0]?.[1] === 'MOS' && t[0]?.[4] === 'TTSDS2',
    );
    if (!tbl) throw new Error('TTSDS2 evaluation table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Ground Truth$/i.test(model)) continue;
      const ttsds2 = leadNum(r[4]);
      if (ttsds2 === undefined) continue;
      const metrics: Record<string, number> = {};
      const mos = leadNum(r[1]); if (mos !== undefined) metrics.mos = mos;
      const cmos = leadNum(r[2]); if (cmos !== undefined) metrics.cmos = cmos;
      const smos = leadNum(r[3]); if (smos !== undefined) metrics.smos = smos;
      rows.push({ model, score: ttsds2, metrics });
    }
    return checked(rows, 20);
  },
};

export default board;
