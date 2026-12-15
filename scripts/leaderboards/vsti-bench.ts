// VSTI-Bench (arXiv:2505.20279, Table 2): Video Spatial-Temporal Intelligence Benchmark across five
// camera and object spatio-temporal reasoning tasks for proprietary and open-source VLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.20279';

function normModel(raw: string): string {
  const s = raw.replace(/[†*]/g, '').trim();
  if (/^Gemini-2\.5 Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'vsti-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.20279',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall average accuracy (%) across five spatio-temporal video reasoning tasks from Table 2.',
  parts: {
    camObjAbsDist: 'Cam-Obj Abs. Dist.',
    camDisplace: 'Cam. Displace.',
    camMovDir: 'Cam. Mov. Dir.',
    objObjRelPos: 'Obj-Obj Rel. Pos.',
    camObjRelDist: 'Cam-Obj Rel. Dist.',
  },
  aliases: {
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'InternVL2-8B': 'internvl2-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) =>
        t.length >= 18 &&
        t[0]?.length === 8 &&
        /Cam-Obj Abs\. Dist\./i.test(t[0]?.[3] ?? '') &&
        t[1]?.[0] === 'Methods',
    );
    if (!tbl) throw new Error('VSTI-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r[0] === r[1]) continue;
      const model = normModel(r[0] ?? '');
      if (!model || /Chance Level|Human Level/i.test(model)) continue;
      const avg = num(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[3]); if (c1 !== undefined) metrics.camObjAbsDist = c1;
      const c2 = num(r[4]); if (c2 !== undefined) metrics.camDisplace = c2;
      const c3 = num(r[5]); if (c3 !== undefined) metrics.camMovDir = c3;
      const c4 = num(r[6]); if (c4 !== undefined) metrics.objObjRelPos = c4;
      const c5 = num(r[7]); if (c5 !== undefined) metrics.camObjRelDist = c5;
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 11);
  },
};

export default board;
