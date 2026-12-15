import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.31000';

export default {
  benchmark: 'seclog-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SecLog-Bench (arXiv:${ARXIV}) HTML Table IV.`,
  headline: 'SecLog-Bench attack-stage prediction accuracy (%) across 29 simulated multi-source cyberattack scenarios from Table IV, with Macro-F1 in stats.',
  stats: {
    macroF1: { name: 'Macro-F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /TABLE IV\b/i.test(x.caption) && /Macro-F1/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('seclog-bench: Table IV not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[1]);
      if (acc === undefined) continue;
      const mf1 = firstNum(r[2]);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(mf1 !== undefined ? { metrics: { macroF1: round(mf1, 2) } } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`seclog-bench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
