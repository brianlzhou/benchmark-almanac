import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://frontalk-benchmark.github.io/';

export default {
  benchmark: 'frontalk',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official FronTalk project leaderboard (arXiv:2601.04203).',
  headline: 'Multi-Turn (Textual) Pass Rate (PR, %) across frontend development dialogues from the official FronTalk leaderboard, with Single-Turn PR/UX, Multi-Turn Textual FR/UX, and Multi-Turn Visual PR/UX in stats.',
  stats: {
    singleTurnPr: { name: 'Single-Turn Pass Rate (PR)', unit: '%', better: 'higher' },
    singleTurnUx: { name: 'Single-Turn UX score', unit: '%', better: 'higher' },
    multiTurnTextFr: { name: 'Multi-Turn (Textual) Failure Rate (FR)', unit: '%', better: 'lower' },
    multiTurnTextUx: { name: 'Multi-Turn (Textual) UX score', unit: '%', better: 'higher' },
    multiTurnVisualPr: { name: 'Multi-Turn (Visual) Pass Rate (PR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(g[0]?.[1] ?? '') && /Single-Turn/i.test(g[0]?.[2] ?? '') && /Multi-Turn/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('frontalk: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 7) continue;
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const mtPr = firstNum(r[4]);
      if (mtPr === undefined) continue;
      const metrics: Record<string, number> = {};
      const stPr = firstNum(r[2]); if (stPr !== undefined) metrics.singleTurnPr = stPr;
      const stUx = firstNum(r[3]); if (stUx !== undefined) metrics.singleTurnUx = stUx;
      const mtFr = firstNum(r[5]); if (mtFr !== undefined) metrics.multiTurnTextFr = mtFr;
      const mtUx = firstNum(r[6]); if (mtUx !== undefined) metrics.multiTurnTextUx = mtUx;
      const mvPr = firstNum(r[7]); if (mvPr !== undefined) metrics.multiTurnVisualPr = mvPr;
      rows.push({ model, score: mtPr, metrics });
    }
    if (rows.length < 12) throw new Error(`frontalk: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
