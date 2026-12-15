// M3Exam evaluates multilingual language models on 12,317 multiple-choice questions from official school exams across nine languages.
// Reads Table 2 from the M3Exam arXiv HTML paper, reporting macro-average accuracy (%) with all nine languages in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.05179';

const board: Leaderboard = {
  benchmark: 'm3exam',
  url: 'https://arxiv.org/abs/2306.05179',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    en: 'English',
    zh: 'Chinese',
    it: 'Italian',
    pt: 'Portuguese',
    vi: 'Vietnamese',
    th: 'Thai',
    sw: 'Swahili',
    af: 'Afrikaans',
    jv: 'Javanese',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.includes('en') && t[0]?.includes('zh') && t[0]?.includes('jv') && t[0]?.includes('avg'),
    );
    if (!table) throw new Error('M3Exam Table 2 missing');
    const langs = ['en', 'zh', 'it', 'pt', 'vi', 'th', 'sw', 'af', 'jv'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(?:random|passing)$/i.test(model)) continue;
      const score = num(r[10]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      langs.forEach((l, i) => {
        const v = num(r[i + 1]);
        if (v !== undefined) metrics[l] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
