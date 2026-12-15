// The source reports no overall score. The headline is the plain mean of LEV, EGY, and GLF dialect generation accuracy (%), computed by this importer.
// Reads Table 11 (dialect generation) and Table 10 (dialect identification F1) from the AraDiCE arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.11404';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'aradice',
  url: 'https://arxiv.org/abs/2409.11404',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports per-dialect generation accuracy separately, so this is the plain mean across Levantine, Egyptian, and Gulf dialects (converted to percent).',
  parts: {
    lev: 'Levantine',
    egy: 'Egyptian',
    glf: 'Gulf',
  },
  stats: {
    dialectIdF1: { name: 'Dialect ID mean F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const gen = tables.find((t) => t[0]?.join('|') === '|LEV|EGY|GLF');
    const did = tables.find((t) => t[0]?.join('|') === '|QADI|ADI|ADD');
    if (!gen) throw new Error('AraDiCE Table 11 missing');
    const didMap = new Map<string, number>();
    if (did) {
      for (const r of did.slice(1)) {
        const m = r[0]?.trim();
        const vals = [num(r[1]), num(r[2]), num(r[3])];
        if (m && !/^(random|sota)$/i.test(m) && vals.every((v) => v !== undefined)) {
          didMap.set(m, r2(((vals[0]! + vals[1]! + vals[2]!) / 3) * 100));
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of gen.slice(1)) {
      const model = r[0]?.trim();
      if (!model || /^random$/i.test(model)) continue;
      const lev = num(r[1]), egy = num(r[2]), glf = num(r[3]);
      if (lev === undefined || egy === undefined || glf === undefined) continue;
      const metrics: Record<string, number> = {
        lev: r2(lev * 100),
        egy: r2(egy * 100),
        glf: r2(glf * 100),
      };
      const f1 = didMap.get(model);
      if (f1 !== undefined) metrics.dialectIdF1 = f1;
      rows.push({
        model,
        score: r2(((lev + egy + glf) / 3) * 100),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
