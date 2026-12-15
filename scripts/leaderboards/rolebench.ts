// RoleBench (arXiv:2310.00746, Tables 3a and 5a): English role-playing instruction generalization
// ROUGE-L score averaged across CUS, RAW, and SPE splits, with role generalization ROUGE-L in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2310.00746';

const board: Leaderboard = {
  benchmark: 'rolebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2310.00746',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'English instruction-generalization average ROUGE-L score across CUS, RAW, and SPE splits from Table 3a, with role-generalization average ROUGE-L from Table 5a in stats.',
  parts: {
    cus: 'CUS ROUGE-L',
    raw: 'RAW ROUGE-L',
    spe: 'SPE ROUGE-L',
  },
  stats: {
    roleGenAvg: { name: 'Role-generalization average ROUGE-L', unit: 'score', better: 'higher' },
  },
  aliases: {
    'LLaMA-2-7B-Chat': 'llama-2-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html).filter(
      (t) => t.length >= 7 && t[0]?.[0] === 'Model' && t[0]?.[1] === 'CUS' && t[0]?.[4] === 'avg.',
    );
    if (tables.length < 3) throw new Error(`Expected 3 RoleBench ROUGE-L tables, got ${tables.length}`);
    const tInstEn = tables[0];
    const tRoleEn = tables[2];

    const roleMap = new Map<string, number>();
    for (const r of tRoleEn.slice(1)) {
      const m = (r[0] ?? '').trim();
      const v = num(r[4]);
      if (m && v !== undefined) roleMap.set(m, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tInstEn.slice(1)) {
      const model = (r[0] ?? '').trim();
      const avg = num(r[4]);
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const cus = num(r[1]); if (cus !== undefined) metrics.cus = cus;
      const raw = num(r[2]); if (raw !== undefined) metrics.raw = raw;
      const spe = num(r[3]); if (spe !== undefined) metrics.spe = spe;
      const rg = roleMap.get(model); if (rg !== undefined) metrics.roleGenAvg = rg;
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
