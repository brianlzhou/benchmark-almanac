import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.30181';

export default {
  benchmark: 'opends-world',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OpenDS-World (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'OpenDS-World overall deep-search accuracy (%) across 200 live-web multimodal tasks from Table 1.',
  parts: {
    low: 'Low difficulty (54 tasks)',
    medium: 'Medium difficulty (61 tasks)',
    high: 'High difficulty (85 tasks)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /OpenDS-World/i.test(x.caption));
    if (!t) throw new Error('opends-world: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[10]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const lo = firstNum(r[1]); if (lo !== undefined) metrics.low = round(lo, 2);
      const md = firstNum(r[4]); if (md !== undefined) metrics.medium = round(md, 2);
      const hi = firstNum(r[7]); if (hi !== undefined) metrics.high = round(hi, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(ov, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`opends-world: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
