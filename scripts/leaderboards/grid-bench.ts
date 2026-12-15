import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.22312';

export default {
  benchmark: 'grid-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Grid-Bench (arXiv:${ARXIV}) HTML Tables 3 and 9.`,
  headline: 'Grid-Bench cell prediction accuracy (%) at T=64 sequential grid operations from Table 3.',
  stats: {
    generationCap: { name: 'Generation token limit', unit: 'tokens', note: 'Table 9 records high reasoning effort for all models except MiniMax M2.5, which used native thinking without an effort parameter.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const requests = tables.find(t => /^Table 9: Six evaluated models/.test(t.caption) && t.rows[0]?.[3] === 'Recorded request parameters');
    if (!requests) throw new Error('Grid-Bench request ledger missing');
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /Cell accuracy/i.test(x.caption));
    if (!t) throw new Error('grid-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const pred = firstNum(r[2]);
      if (pred === undefined) continue;
      const cell = requests.rows.find(row => row[0] === name)?.[3];
      const cap = cell?.match(/^max_(?:completion_)?tokens = (\d+) (.+)$/);
      if (!cap || cap[2] !== (name === 'MiniMax M2.5' ? 'Effort absent; native thinking.' : 'reasoning_effort = "high"'))
        throw new Error('Grid-Bench request parameters changed for ' + name);
      rows.push({ model: guardSnapshot(name), score: round(pred, 1), setting: 'T=64', metrics: { generationCap: Number(cap[1]) } });
    }
    if (rows.length < 5) throw new Error(`grid-bench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
