import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.34047';

export default {
  benchmark: 'arch-b',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ARCH-B (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'ARCH-B four-choice architectural cross-view matching accuracy (%) across 354 questions from Table 1.',
  stats: {
    validRate: { name: 'Valid response rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Valid Response Rate/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('arch-b: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      let name = (r[1] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      let setting: string | undefined;
      if (/\s+reasoning$/i.test(name)) {
        name = name.replace(/\s+reasoning$/i, '').trim();
        setting = 'reasoning';
      }
      const acc = firstNum(r[3]);
      if (acc === undefined) continue;
      const valid = firstNum(r[4]);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(setting ? { setting } : {}),
        ...(valid !== undefined ? { metrics: { validRate: round(valid, 2) } } : {}),
      });
    }
    if (rows.length < 18) throw new Error(`arch-b: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
