// HABI-Bench (Westlake University Inception3D Lab): multi-view indoor depth and camera pose benchmark on 117 held-out scenes.
// Reads the multi-view geometry evaluation table on https://sibo2rr.github.io/HABI-12K/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text as htmlText } from '../lib/html.ts';

const URL = 'https://sibo2rr.github.io/HABI-12K/';

const board: Leaderboard = {
  benchmark: 'habi-bench',
  url: 'https://sibo2rr.github.io/HABI-12K/#benchmark',
  feed: URL,
  terms: 'Published on the public HABI-12K project page.',
  static: 'paper',
  headline: 'Mean relative depth error (AbsRel, lower is better) across 8, 16 and 32 views on the 117 held-out HABI-Bench scenes.',
  parts: {
    absRel8: { name: '8 views (AbsRel)', group: 'View count', unit: 'score', better: 'lower' },
    absRel16: { name: '16 views (AbsRel)', group: 'View count', unit: 'score', better: 'lower' },
    absRel32: { name: '32 views (AbsRel)', group: 'View count', unit: 'score', better: 'lower' },
  },
  stats: {
    delta1_8: { name: '8-view depth delta1', unit: '%', better: 'higher' },
    ate8: { name: '8-view camera ATE', unit: 'score', better: 'lower' },
    auc8: { name: '8-view pose AUC@30', unit: '%', better: 'higher' },
    delta1_16: { name: '16-view depth delta1', unit: '%', better: 'higher' },
    ate16: { name: '16-view camera ATE', unit: 'score', better: 'lower' },
    auc16: { name: '16-view pose AUC@30', unit: '%', better: 'higher' },
    delta1_32: { name: '32-view depth delta1', unit: '%', better: 'higher' },
    ate32: { name: '32-view camera ATE', unit: 'score', better: 'lower' },
    auc32: { name: '32-view pose AUC@30', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const tbl = tables.find((t) => /AbsRel/i.test(t) && /VGGT/i.test(t));
    if (!tbl) throw new Error('HABI-Bench: missing multi-view geometry table');

    const rows: LeaderboardRow[] = [];
    for (const trMatch of tbl.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...trMatch[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
      if (cells.length !== 13) continue;
      const model = cells[0].replace(/\s+/g, ' ').replace(/^π\s+3$/, 'π3').replace(/^R\s+3$/, 'R3').trim();
      const nums = cells.slice(1).map((c) => Number(c));
      if (!model || nums.some((n) => !Number.isFinite(n))) continue;
      const [absRel8, delta1_8, ate8, auc8, absRel16, delta1_16, ate16, auc16, absRel32, delta1_32, ate32, auc32] = nums;
      const meanAbsRel = Math.round(((absRel8 + absRel16 + absRel32) / 3) * 10000) / 10000;
      rows.push({
        model,
        score: meanAbsRel,
        metrics: {
          absRel8,
          delta1_8,
          ate8,
          auc8,
          absRel16,
          delta1_16,
          ate16,
          auc16,
          absRel32,
          delta1_32,
          ate32,
          auc32,
        },
      });
    }
    if (rows.length < 9) throw new Error(`HABI-Bench: expected 9 models, got ${rows.length}`);
    return rows;
  },
};

export default board;
