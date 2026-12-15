import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'worldphy',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.34130',
  feed: 'https://arxiv.org/html/2611.34130',
  terms: 'Table 4 from the WorldPhy paper (arXiv:2611.34130, CC BY 4.0).',
  headline: 'Overall micro F1 against 1,400 human rubric ratings across seven physical plausibility dimensions.',
  stats: {
    macroF1: { name: 'Overall Macro F1', unit: '%' },
    accuracy: { name: 'Overall Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.34130');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /1,400 human rubric ratings/i.test(t.caption));
    if (!tbl) throw new Error('WorldPhy Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const microF1 = firstNum(r[15]);
      const macroF1 = firstNum(r[16]);
      const acc = firstNum(r[17]);
      if (microF1 === undefined) continue;
      const name = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
      rows.push({
        model: guardSnapshot(name),
        score: microF1,
        metrics: {
          ...(macroF1 !== undefined ? { macroF1 } : {}),
          ...(acc !== undefined ? { accuracy: acc } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
