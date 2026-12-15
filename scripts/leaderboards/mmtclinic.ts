import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.04842';

export default {
  benchmark: 'mmtclinic',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMTClinic (arXiv:${ARXIV}) HTML Tables 1 and 5.`,
  headline: 'Plain unweighted mean MCQ accuracy (%) across MMTClinic Tasks 1, 2, and 3 (Text + Time Series) from Table 1.',
  parts: {
    task1: 'Task 1',
    task2: 'Task 2',
    task3: 'Task 3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 1\b/i.test(x.caption) && /Task1/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('mmtclinic: Table 1 not found');

    const sizes = tables.find(x => /^Table 5:/.test(x.caption) && x.rows[0]?.[1] === 'Parameters');
    if (!sizes) throw new Error('mmtclinic: Table 5 not found');
    const byModel = new Map(sizes.rows.slice(1).map(r => [r[0], /^(\d+(?:\.\d+)?)B$/.exec(r[1] ?? '')]));
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /^(?:Small|Large|Commercial|Closed|Open)\s+LLMs?$/i.test(name)) continue;
      if (/^Gemini-2-flash$/i.test(name)) name = 'Gemini-2.0-Flash';
      const t1 = firstNum(r[1]);
      const t2 = firstNum(r[2]);
      const t3 = firstNum(r[3]);
      if (t1 === undefined || t2 === undefined || t3 === undefined) continue;
      const size = byModel.get(r[0]);
      rows.push({
        model: guardSnapshot(name),
        ...(size ? { params: Number(size[1]) } : {}),
        score: round((t1 + t2 + t3) / 3, 2),
        metrics: { task1: round(t1, 2), task2: round(t2, 2), task3: round(t3, 2) },
      });
    }
    if (rows.length < 8) throw new Error(`mmtclinic: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
