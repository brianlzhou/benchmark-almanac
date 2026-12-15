import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODE_LABEL: Record<string, string> = {
  T: 'Thinking',
  D: 'Direct',
  API: 'API',
};

const board: Leaderboard = {
  benchmark: 'egogears',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.37938',
  feed: 'https://arxiv.org/html/2609.37938',
  terms: 'Table 4 from the EgoGears paper (arXiv:2609.37938, CC BY 4.0).',
  headline: 'Multi-video exact-set accuracy on 1,487 egocentric outdoor route reasoning questions.',
  stats: {
    multiJaccard: { name: 'Multi-Video Jaccard', unit: '%' },
    singleExact: { name: 'Single-Video Exact', unit: '%' },
    singleJaccard: { name: 'Single-Video Jaccard', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.37938');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Exact-set versus partial-credit/i.test(t.caption));
    if (!tbl) throw new Error('EgoGears Table 4 not found');
    const rows: LeaderboardRow[] = [];
    let family = '';
    let curVariant = '';
    for (const r of tbl.rows) {
      const c0 = r[0]?.trim() ?? '';
      const mode = r[1]?.trim() ?? '';
      if (/^Model$/i.test(c0) || (!c0 && !mode)) continue;
      if (c0 && !mode) {
        family = c0.replace(/\s*\(API\)\s*$/i, '').trim();
        curVariant = '';
        continue;
      }
      if (!family) continue;
      if (c0) curVariant = c0;
      if (!curVariant || isRefRow(curVariant)) continue;
      const singleEx = firstNum(r[2]);
      const singleJac = firstNum(r[3]);
      const multiEx = firstNum(r[4]);
      const multiJac = firstNum(r[5]);
      if (multiEx === undefined) continue;
      const fullName = family === 'Gemini'
        ? 'Gemini ' + curVariant.replace(/-/g, ' ')
        : family + '-' + curVariant;
      rows.push({
        model: guardSnapshot(fullName),
        setting: MODE_LABEL[mode] ?? mode,
        score: multiEx,
        metrics: {
          ...(multiJac !== undefined ? { multiJaccard: multiJac } : {}),
          ...(singleEx !== undefined ? { singleExact: singleEx } : {}),
          ...(singleJac !== undefined ? { singleJaccard: singleJac } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
