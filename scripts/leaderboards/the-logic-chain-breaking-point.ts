import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.20447';

export default {
  benchmark: 'the-logic-chain-breaking-point',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from The Logic Chain Breaking Point (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'The Logic Chain Breaking Point Phase 3 contradiction detection accuracy (%) across 16 open-weight models from Table 2 (reported proportions scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /breaking points/i.test(x.caption));
    if (!t) throw new Error('the-logic-chain-breaking-point: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawName = (r[0] ?? '').trim();
      if (!rawName || isRefRow(rawName)) continue;
      if (/^phi-4-reasoning-plus$/i.test(rawName) && /^Small$/i.test((r[4] ?? '').trim())) continue;
      const name = rawName.replace(/^[a-z0-9-]+_-_/i, '').replace(/:/g, '-').trim();
      const acc = firstNum(r[3]);
      if (acc === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(acc <= 1 ? acc * 100 : acc, 1) });
    }
    if (rows.length < 12) throw new Error(`the-logic-chain-breaking-point: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
