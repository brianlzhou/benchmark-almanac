import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://vincenthancoder.github.io/ViGoR-Bench/';

export default {
  benchmark: 'vigor-bench',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official ViGoR-Bench project leaderboard (arXiv:2603.25823).',
  headline: 'Result Average score (Res.Avg, %) across Basic Consistency, Reasoning Outcome, Visual Quality, and Reasoning Alignment from the official ViGoR-Bench leaderboard, with Process Average in stats.',
  parts: {
    resBc: 'Result BC',
    resRo: 'Result RO',
    resVq: 'Result VQ',
    resRa: 'Result RA',
  },
  stats: {
    procAvg: { name: 'Process Average (Proc.Avg)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 15 && g[0]?.some((c) => /^Model$/i.test(c)) && g[0]?.some((c) => /Proc\.Avg/i.test(c)),
    );
    if (!t) throw new Error('vigor-bench: main leaderboard table not found');
    const hdr = t[0];
    const mIdxFromEnd = hdr.length - hdr.findIndex((c) => /^Model$/i.test(c));
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < mIdxFromEnd) continue;
      const mCol = r.length - mIdxFromEnd;
      const raw = cleanCell(r[mCol] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const procMode = mCol >= 1 ? cleanCell(r[mCol - 1] ?? '') : '';
      const setting = procMode && !/^[—-]+$|^Edit$|^Unified$/i.test(procMode) ? procMode : undefined;
      const resAvg = firstNum(r[r.length - 1]);
      if (resAvg === undefined) continue;
      const key = `${raw.toLowerCase()}||${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      const bc = firstNum(r[r.length - 5]); if (bc !== undefined) metrics.resBc = bc;
      const ro = firstNum(r[r.length - 4]); if (ro !== undefined) metrics.resRo = ro;
      const vq = firstNum(r[r.length - 3]); if (vq !== undefined) metrics.resVq = vq;
      const ra = firstNum(r[r.length - 2]); if (ra !== undefined) metrics.resRa = ra;
      const pAvg = firstNum(r[r.length - 6]); if (pAvg !== undefined) metrics.procAvg = pAvg;
      rows.push({ model: guardSnapshot(raw), ...(setting ? { setting } : {}), score: resAvg, metrics });
    }
    if (rows.length < 15) throw new Error(`vigor-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
