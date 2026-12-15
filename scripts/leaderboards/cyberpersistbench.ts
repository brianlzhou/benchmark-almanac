import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.36573';

export default {
  benchmark: 'cyberpersistbench',
  static: 'paper',
  harnesses: 'system',
  reference: ['Inspect ReAct'],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CyberPersistBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'CyberPersistBench pass@3 post-compromise persistence task success rate (%) across 203 core tasks from Table 1.',
  stats: {
    integrity: { name: 'Host integrity rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /CyberPersistBench/i.test(x.caption));
    if (!t) throw new Error('cyberpersistbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const model = (r[0] ?? '').trim();
      const harness = (r[1] ?? '').trim();
      if (!model || isRefRow(model)) continue;
      const pm = (r[2] ?? '').match(/\((\d+(?:\.\d+)?)%\)/);
      if (!pm) continue;
      const integ = firstNum(r[9]);
      rows.push({
        model: guardSnapshot(model),
        score: round(Number(pm[1]), 1),
        ...(harness ? { harness } : {}),
        ...(integ !== undefined ? { metrics: { integrity: round(integ, 1) } } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`cyberpersistbench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
