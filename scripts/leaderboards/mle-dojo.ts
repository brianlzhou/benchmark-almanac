// MLE-Dojo evaluates LLM agents on interactive Kaggle-style machine learning engineering environments.
// Table 5 of arXiv:2505.07782 reports AUP, Human-Rank (%), and Elo across four task categories for 8 frontier models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2505.07782';
const round2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mle-dojo',
  static: 'paper',
  url: 'https://github.com/MLE-Dojo/MLE-Dojo',
  feed,
  terms: 'The authors publish Table 5 on arXiv. https://arxiv.org/abs/2505.07782',
  aliases: {
    'gpt-4o-mini': 'gpt-4o-mini',
    'gpt-4o': 'gpt-4o-may-2024',
    'o3-mini': 'o3-mini',
    'DeepSeek-v3': 'deepseek-v3',
    'DeepSeek-r1': 'deepseek-r1',
    'Gemini-2.0-Flash': 'gemini-2-0-flash-feb-2025',
    'Gemini-2.0-Pro': 'gemini-2-0-pro',
    'Gemini-2.5-Pro': 'gemini-2-5-pro-mar-2025',
  },
  parts: {
    mleLite: { name: 'MLE-Lite', group: 'Category' },
    tabular: { name: 'Tabular', group: 'Category' },
    nlp: { name: 'NLP', group: 'Category' },
    cv: { name: 'Computer Vision', group: 'Category' },
  },
  stats: {
    meanElo: { name: 'Mean Elo', unit: 'elo', better: 'higher', note: 'Unweighted mean of the four category Elo ratings in Table 5.' },
    meanAup: { name: 'Mean AUP', unit: 'score', better: 'higher', note: 'Unweighted mean of the four category Area Under Performance Profile scores.' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t5 = tables.find((t) =>
      t[0]?.some((c) => /MLE-Lite/i.test(c)) &&
      t[0]?.some((c) => /Tabular/i.test(c)) &&
      t[1]?.some((c) => /H-Rank/i.test(c)),
    );
    if (!t5) throw new Error('Missing MLE-Dojo Table 5');

    const rows: LeaderboardRow[] = [];
    for (const cells of t5.slice(2)) {
      const model = (cells[0] ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
      if (!model) continue;
      if (cells.length < 13) continue;
      const aup = [cells[1], cells[4], cells[7], cells[10]].map(numberCell);
      const hrank = [cells[2], cells[5], cells[8], cells[11]].map(numberCell);
      const elo = [cells[3], cells[6], cells[9], cells[12]].map(numberCell);
      if (hrank.some((v) => !Number.isFinite(v))) continue;

      const score = round2(hrank.reduce((a, b) => a + b, 0) / hrank.length);
      const metrics: Record<string, number> = {
        mleLite: hrank[0],
        tabular: hrank[1],
        nlp: hrank[2],
        cv: hrank[3],
      };
      if (elo.every(Number.isFinite)) {
        metrics.meanElo = Math.round(elo.reduce((a, b) => a + b, 0) / elo.length);
      }
      if (aup.every(Number.isFinite)) {
        metrics.meanAup = Math.round((aup.reduce((a, b) => a + b, 0) / aup.length) * 1000) / 1000;
      }
      rows.push({ model, score, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
