import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.20695';

export default {
  benchmark: 'industrialknoweval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from IndustrialKnowEval (arXiv:${ARXIV}) HTML Table IV.`,
  headline: 'IndustrialKnowEval mean zero-shot accuracy (%) across seven industrial engineering sectors from Table IV (reported proportions scaled to percent).',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE IV\b/i.test(x.caption) && /Power/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('industrialknoweval: Table IV not found');
    const meanIdx = t.rows[0].findIndex((h) => /^Mean$/i.test(h));
    if (meanIdx < 0) throw new Error('industrialknoweval: Mean column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const raw = firstNum(r[meanIdx]);
      if (raw === undefined) continue;
      const mapped = /^Qwen[- ]?Plus$/i.test(name) ? 'Qwen-Plus (2025-09-11)' : guardSnapshot(name);
      rows.push({ model: mapped, score: round(raw <= 1 ? raw * 100 : raw, 2) });
    }
    if (rows.length < 12) throw new Error(`industrialknoweval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
