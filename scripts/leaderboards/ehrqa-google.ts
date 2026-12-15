// EHRQA (Google) evaluates multi-hop, temporal, and arithmetic question answering over synthetic outpatient FHIR electronic health records.
// Table 14 and the Appendix summary table of the benchmark-introducing MedGemma Technical Report publish EHRQA accuracy (%) for eight models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.05201';

const normalizeModel = (raw: string): { model: string; setting?: string } => {
  const s = raw.trim();
  if (/^Gemini 2\.5 Flash$/i.test(s)) return { model: 'Gemini 2.5 Flash (snapshot unspecified)' };
  if (/^Gemini 2\.5 Pro$/i.test(s)) return { model: 'Gemini 2.5 Pro (snapshot unspecified)' };
  if (/^MedGemma 27B Text-only \(RL\)$/i.test(s)) return { model: 'MedGemma 27B Text-only', setting: 'RL' };
  return { model: s };
};

const board: Leaderboard = {
  benchmark: 'ehrqa-google',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.05201',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.05201 with robots.txt allowing HTML access.',
  headline: 'EHRQA electronic health record retrieval accuracy (%) in MedGemma Technical Report',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const mainTable = tables.find(
      tbl => tbl[1]?.[0] === 'Type' && tbl.some(r => r[0] === 'EHRQA') && tbl[1]?.includes('o3'),
    );
    const summaryTable = tables.find(
      tbl => tbl[0]?.includes('MedGemma 4B Multimodal') && tbl.some(r => r[0] === 'EHRQA'),
    );
    if (!mainTable || !summaryTable) throw new Error('MedGemma EHRQA tables not found');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    const addRow = (rawModel: string, score: number | undefined) => {
      if (!rawModel || score === undefined) return;
      const { model, setting } = normalizeModel(rawModel);
      const key = `${model}||${setting ?? ''}`;
      if (seen.has(key)) return;
      seen.add(key);
      rows.push(setting ? { model, setting, score } : { model, score });
    };

    const ehrMain = mainTable.find(r => r[0] === 'EHRQA')!;
    for (let c = 1; c < mainTable[1].length; c++) {
      addRow(mainTable[1][c], num(ehrMain[c]));
    }

    const ehrSum = summaryTable.find(r => r[0] === 'EHRQA')!;
    for (let c = 2; c < summaryTable[0].length; c++) {
      addRow(summaryTable[0][c], num(ehrSum[c]));
    }

    return checked(rows);
  },
};

export default board;
