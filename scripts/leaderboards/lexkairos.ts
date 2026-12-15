import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'lexkairos',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.09106',
  feed: 'https://arxiv.org/html/2608.09106',
  terms: 'Table 2 from the LexKairos paper (arXiv:2608.09106, CC BY 4.0).',
  headline: 'Overall accuracy across nine Chinese legal subtasks on LexKairos.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.09106');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /LexKairos/i.test(t.caption));
    if (!tbl) throw new Error('LexKairos Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let lastModel = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^1-1$/i.test(raw) || isRefRow(raw)) continue;
      const sc = firstNum(r[1]);
      if (sc === undefined) continue;
      if (/^w\/\s*(thinking|cot)/i.test(raw)) {
        if (!lastModel) continue;
        const setting = /thinking/i.test(raw) ? 'Thinking' : 'CoT';
        rows.push({ model: guardSnapshot(lastModel), setting, score: sc });
      } else {
        lastModel = raw;
        rows.push({ model: guardSnapshot(raw), score: sc });
      }
    }
    return rows;
  },
};

export default board;
