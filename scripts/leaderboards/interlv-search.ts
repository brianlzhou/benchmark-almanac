import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Exact level counts verified from Section 2.4 of arXiv:2605.07510: 975 (Level 1), 225 (Level 2), 861 (Level 3); total = 2,061.
const N1 = 975;
const N2 = 225;
const N3 = 861;
const NTOTAL = N1 + N2 + N3;

const board: Leaderboard = {
  benchmark: 'interlv-search',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.07510',
  feed: 'https://arxiv.org/html/2605.07510',
  terms: 'Table 2 from the InterLV-Search paper (arXiv:2605.07510, CC BY 4.0).',
  headline: 'Task-count-weighted final-answer accuracy across Level 1 (975), Level 2 (225), and Level 3 (861) using InterLV-Agent (+Tool).',
  reference: ['InterLV-Agent'],
  parts: {
    level1: 'Level 1 (+Tool)',
    level2: 'Level 2 (+Tool)',
    level3: 'Level 3 (+Tool)',
  },
  stats: {
    directOverall: { name: 'Direct Answering Weighted Avg', unit: '%', better: 'higher' },
    level3Single: { name: 'Level 3 Single-Branch (+Tool)', unit: '%', better: 'higher' },
    level3Multi: { name: 'Level 3 Multi-Branch (+Tool)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.07510');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Main results on InterLV-Search/i.test(t.caption));
    if (!tbl) throw new Error('InterLV-Search Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Model|Proprietary|Open-Source)/i.test(name) || isRefRow(name)) continue;
      const d1 = firstNum(r[1]);
      const t1 = firstNum(r[2]);
      const d2 = firstNum(r[4]);
      const t2 = firstNum(r[5]);
      const d3 = firstNum(r[7]);
      const t3 = firstNum(r[8]);
      const t3Single = firstNum(r[9]);
      const t3Multi = firstNum(r[10]);
      if (t1 === undefined || t2 === undefined || t3 === undefined) continue;
      const score = round((N1 * t1 + N2 * t2 + N3 * t3) / NTOTAL, 2);
      const directOverall =
        d1 !== undefined && d2 !== undefined && d3 !== undefined
          ? round((N1 * d1 + N2 * d2 + N3 * d3) / NTOTAL, 2)
          : undefined;
      rows.push({
        model: guardSnapshot(name),
        harness: 'InterLV-Agent',
        score,
        metrics: {
          level1: t1,
          level2: t2,
          level3: t3,
          ...(directOverall !== undefined ? { directOverall } : {}),
          ...(t3Single !== undefined ? { level3Single: t3Single } : {}),
          ...(t3Multi !== undefined ? { level3Multi: t3Multi } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
