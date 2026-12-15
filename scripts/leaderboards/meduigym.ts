import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.30983';

export default {
  benchmark: 'meduigym',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedUIGym (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'MedUIGym average Pass@1 and ATC score (%) across eight in-distribution EHR GUI sources from Table 3.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /MIMIC/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('meduigym: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /API-based|Open-Source|Proprietary/i.test(name)) continue;
      const avg = firstNum(r[10]);
      if (avg === undefined) continue;
      const eff = (r[1] ?? '').trim();
      const setting = eff && eff !== '-' && eff !== '✓' && eff !== '✗' && eff !== '×' && eff !== 'x' ? eff.toLowerCase() : (eff === '✓' ? 'thinking' : undefined);
      rows.push({
        model: guardSnapshot(name),
        score: round(avg, 1),
        ...(setting ? { setting } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`meduigym: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
