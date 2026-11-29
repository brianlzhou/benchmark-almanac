import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2601.14952';

const board: Leaderboard = {
  benchmark: 'corpusqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2601.14952',
  feed: `${FEED} (Tables 2 and 3)`,
  terms: 'arXiv HTML rendering of the CorpusQA paper, published by Alibaba Tongyi on arXiv.',
  parts: {
    financialZh: 'Financial (Chinese)',
    financialEn: 'Financial (English)',
    educationEn: 'Education (English)',
    realEstateEn: 'Real estate (English)',
  },
  aliases: {
    'MiniMax-M1-80k': 'minimax-m1-80k',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const allTables = tables(html);
    const resultTables = allTables.filter(
      (t) =>
        t.length >= 6 &&
        t[0]?.some((c) => c.text.includes('Financial-zh')) &&
        t[0]?.some((c) => c.text.includes('Overall'))
    );
    if (!resultTables.length) throw new Error('CorpusQA results tables not found');

    const rows: LeaderboardRow[] = [];
    for (const tbl of resultTables) {
      let currentSet = '';
      for (const r of tbl.slice(1)) {
        const first = r[0]?.text.trim() ?? '';
        if (!first) continue;
        const setMatch = first.match(/^Set\d+\s*\(([^)]+)\)/i);
        if (setMatch) {
          currentSet = setMatch[1].trim();
          continue;
        }
        const score = num(r[5]?.text);
        if (score === undefined) continue;

        let model = first;
        let mode = '';
        const modeMatch = first.match(/^(Memory Agent|RAG)\s*-\s*(.+)$/i);
        if (modeMatch) {
          mode = modeMatch[1].trim();
          model = modeMatch[2].trim();
        }
        const setting = [currentSet, mode].filter(Boolean).join(', ') || undefined;

        const metrics: Record<string, number> = {};
        const fz = num(r[1]?.text);
        const fe = num(r[2]?.text);
        const ee = num(r[3]?.text);
        const re = num(r[4]?.text);
        if (fz !== undefined) metrics.financialZh = fz;
        if (fe !== undefined) metrics.financialEn = fe;
        if (ee !== undefined) metrics.educationEn = ee;
        if (re !== undefined) metrics.realEstateEn = re;

        rows.push({ model, score, setting, metrics });
      }
    }
    return rows;
  },
};

export default board;
