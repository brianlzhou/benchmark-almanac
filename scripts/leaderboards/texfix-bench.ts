import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.07617';

function parseBracketCi(s: string): [number, number] | undefined {
  const m = s.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  return m ? [round2(Number(m[1])), round2(Number(m[2]))] : undefined;
}

const leaderboard: Leaderboard = {
  benchmark: 'texfix-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Intent-to-treat document compilation repair rate (CR_itt, %) on the 6,613-instance balanced matrix (Table 6)',
  terms: `Scores parsed from Table 6 of the TeXFix-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    crApi: { name: 'CR_api', note: 'Compile rate among API-completed responses (%)', unit: '%', better: 'higher' },
    deliveryRate: { name: 'Delivery', note: 'API completion delivery rate (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+6\b/i.test(tbl.caption) && tbl.rows.some((r) => /CR\s*itt/i.test(r.join(' '))));
    if (!t) throw new Error('texfix-bench: Table 6 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 8) continue;
      const rawCell = cleanModel(r[0] ?? '');
      if (!rawCell || /^model$/i.test(rawCell)) continue;
      const model = rawCell.includes('/') ? rawCell.split('/').slice(1).join('/') : rawCell;
      const crItt = firstNum(r[6] ?? '');
      if (crItt === undefined) continue;

      const metrics: Record<string, number> = {};
      const delivery = firstNum(r[4] ?? '');
      const crApi = firstNum(r[5] ?? '');
      if (crApi !== undefined) metrics.crApi = round2(crApi);
      if (delivery !== undefined) metrics.deliveryRate = round2(delivery);

      const ci = parseBracketCi(r[7] ?? '');
      const entry: LeaderboardRow = {
        model,
        score: round2(crItt),
        metrics,
      };
      if (ci) {
        entry.low = ci[0];
        entry.high = ci[1];
      }
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
