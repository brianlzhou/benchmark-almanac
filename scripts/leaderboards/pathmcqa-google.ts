// PathMCQA (Google) evaluates 4- to 9-option histopathology patch classification across 450 patches covering cancer identification, grading, and subtype.
// Table 8 and the Appendix summary table of the benchmark-introducing MedGemma Technical Report publish zero-shot accuracy (%) for six multimodal models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.05201';

const normalizeModel = (raw: string): string => {
  const s = raw.trim();
  if (/^Gemini v?2\.5 Flash$/i.test(s)) return 'Gemini 2.5 Flash (snapshot unspecified)';
  if (/^Gemini v?2\.5 Pro$/i.test(s)) return 'Gemini 2.5 Pro (snapshot unspecified)';
  if (/^MedGemma 27B Multimodal$/i.test(s)) return 'MedGemma 27B';
  return s;
};

const board: Leaderboard = {
  benchmark: 'pathmcqa-google',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.05201',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.05201 with robots.txt allowing HTML access.',
  headline: 'Zero-shot histopathology classification accuracy (%) on PathMCQA (Table 8 and Appendix)',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t8 = tables.find(
      tbl => tbl[1]?.[1] === 'Dataset' && tbl.some(r => /^PathMCQA$/i.test(r[1] ?? '')),
    );
    const summaryTable = tables.find(
      tbl => tbl[0]?.includes('MedGemma 27B Multimodal') && tbl.some(r => /^PathMCQA$/i.test(r[0] ?? '')),
    );
    if (!t8 || !summaryTable) throw new Error('MedGemma PathMCQA tables not found');

    const rows: LeaderboardRow[] = [];
    const pathRow = t8.find(r => /^PathMCQA$/i.test(r[1] ?? ''))!;
    for (let c = 3; c < t8[1].length; c++) {
      const score = num(pathRow[c]);
      if (score === undefined) continue;
      rows.push({ model: normalizeModel(t8[1][c]), score });
    }

    const mmCol = summaryTable[0].indexOf('MedGemma 27B Multimodal');
    const sumRow = summaryTable.find(r => /^PathMCQA$/i.test(r[0] ?? ''))!;
    const mmScore = mmCol >= 0 ? num(sumRow[mmCol]) : undefined;
    if (mmScore !== undefined) {
      rows.push({ model: 'MedGemma 27B', score: mmScore });
    }
    return checked(rows);
  },
};

export default board;
