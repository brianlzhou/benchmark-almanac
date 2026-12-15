// LOFT evaluates long-context language models up to 1M tokens on text retrieval, visual retrieval, audio retrieval, RAG, SQL, and many-shot ICL.
// Reads Table 2 (128k context test set) from the arXiv HTML paper using flatPaperTables, reporting unweighted mean (%) across the four text task averages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.13121';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'loft',
  url: 'https://arxiv.org/abs/2406.13121',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean (%) of Text Retrieval, RAG, SQL, and Many-Shot ICL averages on the LOFT 128k test set from Table 2, with Visual Retrieval average in stats.',
  parts: {
    textRetrieval: 'Text Retrieval',
    rag: 'RAG',
    sql: 'SQL',
    manyShotIcl: 'Many-Shot ICL',
  },
  stats: {
    visualRetrieval: { name: 'Visual Retrieval', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude 3 Opus': 'claude-3-opus',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find(
      (t) => t[0]?.[1] === 'Dataset' && t[0]?.includes('Gemini 1.5 Pro') && t[0]?.includes('GPT-4o'),
    );
    if (!table) throw new Error('LOFT Table 2 missing');
    const findAvg = (task: string) => table.find((r) => r[0]?.trim() === task && r[1]?.trim() === 'Average');
    const tr = findAvg('Text Retrieval');
    const vr = findAvg('Visual Retrieval');
    const rag = findAvg('RAG');
    const sql = findAvg('SQL');
    const icl = findAvg('Many-Shot ICL');
    if (!tr || !rag || !sql || !icl) throw new Error('LOFT category average rows missing');
    const rows: LeaderboardRow[] = [];
    for (let c = 2; c <= 4; c++) {
      const model = (table[0][c] ?? '').trim();
      const vTr = num(tr[c]);
      const vRag = num(rag[c]);
      const vSql = num(sql[c]);
      const vIcl = num(icl[c]);
      if (!model || vTr === undefined || vRag === undefined || vSql === undefined || vIcl === undefined) continue;
      const textRetrieval = r2(vTr * 100);
      const ragScore = r2(vRag * 100);
      const sqlScore = r2(vSql * 100);
      const manyShotIcl = r2(vIcl * 100);
      const metrics: Record<string, number> = {
        textRetrieval,
        rag: ragScore,
        sql: sqlScore,
        manyShotIcl,
      };
      const vVr = num(vr?.[c]);
      if (vVr !== undefined) metrics.visualRetrieval = r2(vVr * 100);
      rows.push({
        model,
        setting: '128k context',
        score: r2((textRetrieval + ragScore + sqlScore + manyShotIcl) / 4),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
