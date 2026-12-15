import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.14758';

export default {
  benchmark: 'mdu-multilingual-documents',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MDU (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'MDU average score (%) across 13 multilingual document understanding tasks in five European languages from Table 2.',
  stats: {
    activeParams: { name: 'Active parameters', unit: 'billions', note: 'Table 2 marks active sizes with A after the total parameter count.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /\bAVG\b/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('mdu-multilingual-documents: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /^(?:Small|Medium|Large|Commercial|Proprietary|Open)\b/i.test(name)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      // Table 2 puts total size first and active size after the A in MoE labels.
      const size = /\((\d+(?:\.\d+)?)B(?:-A(\d+(?:\.\d+)?)B)?\)$/.exec(name);
      name = name
        .replace(/\s*\(commercial[^)]*\)\s*$/i, '')
        .replace(/\s*\(([\d.]+B)\)\s*$/i, '-$1')
        .trim();
      rows.push({
        model: guardSnapshot(name), score: round(avg, 1),
        ...(size ? { params: Number(size[1]) } : {}),
        ...(size?.[2] ? { metrics: { activeParams: Number(size[2]) } } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`mdu-multilingual-documents: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
