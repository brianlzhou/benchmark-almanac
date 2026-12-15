// IMO-AG-30 evaluates automated geometry theorem provers on 30 Olympiad geometry problems under a time limit.
// Reads Table 4 (IMO-AG-30 solved out of 30, plus IMO-AG-50 solved where reported) from the JMLR 2025 AlphaGeometry2 PDF.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://jmlr.org/papers/volume26/25-1654/25-1654.pdf';

const board: Leaderboard = {
  benchmark: 'imo-ag-30',
  static: 'paper',
  url: 'https://jmlr.org/papers/v26/25-1654.html',
  feed: FEED,
  terms: 'JMLR publishes open-access articles under CC BY 4.0 at https://jmlr.org/papers/v26/25-1654.html.',
  stats: {
    imoAg50: { name: 'IMO-AG-50 Solved (of 50)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper
      .split('Table 4: Evaluation on IMO-AG-50 benchmark')[0]
      ?.split('System description')
      .at(-1);
    if (!block?.includes('AG2 full setting')) throw new Error('IMO-AG-30 Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s+(\d+(?:\.\d+)?|-)\s+(\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      let model = m[1].trim();
      if (/^Average\s+(?:bronze|silver|gold)\s+medalist/i.test(model)) continue;
      model = model.replace(/\s*\([A-Z][^)]*,\s*\d{4}\)\s*$/, '').trim();
      if (model === 'OpenAI o1') model = 'OpenAI o1 (snapshot unspecified)';
      const ag50 = m[2] === '-' ? undefined : Number(m[2]);
      rows.push({
        model,
        score: Number(m[3]),
        ...(ag50 !== undefined ? { metrics: { imoAg50: ag50 } } : {}),
      });
    }
    return checked(rows, 10);
  },
};

export default board;
