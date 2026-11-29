// LPFQA (ByteDance Seed and collaborators) results from Table 2 of arXiv:2511.06346.
// Headline is Overall accuracy (%) across 430 long-tail professional questions, with the seven primary
// academic and engineering domains kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2511.06346';
const HTML = 'https://arxiv.org/html/2511.06346';

const board: Leaderboard = {
  benchmark: 'lpfqa',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 2)`,
  terms: PAPER_TERMS,
  parts: {
    lifeSci: { name: 'Life sciences', group: 'Domain' },
    maths: { name: 'Mathematics', group: 'Domain' },
    naturalSci: { name: 'Natural sciences', group: 'Domain' },
    socialSci: { name: 'Social sciences', group: 'Domain' },
    ee: { name: 'Electrical engineering', group: 'Domain' },
    appliedTech: { name: 'Applied technology', group: 'Domain' },
    cs: { name: 'Computer science', group: 'Domain' },
  },
  aliases: {
    'GPT-5': 'gpt-5',
    'Gemini-3-Pro': 'gemini-3-pro',
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
    'Qwen-3-235B': 'qwen3-235b-a22b',
    'Qwen3-235B': 'qwen3-235b-a22b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Life Sci' && g[0]?.[8] === 'Overall',
    );
    if (!t) throw new Error('LPFQA Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 9 || !r[0] || /^All Models Avg/i.test(r[0].trim())) continue;
      let model = r[0].trim();
      let setting: string | undefined;
      if (/-High$/i.test(model)) {
        model = model.replace(/-High$/i, '');
        setting = 'High';
      } else if (/-Thinking$/i.test(model) && !/^(?:Seed-1\.6|Kimi-K2)/i.test(model)) {
        model = model.replace(/-Thinking$/i, '');
        setting = 'Thinking';
      } else if (/-Instruct$/i.test(model)) {
        model = model.replace(/-Instruct$/i, '');
        setting = 'Instruct';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[8]),
        metrics: {
          lifeSci: numberCell(r[1]),
          maths: numberCell(r[2]),
          naturalSci: numberCell(r[3]),
          socialSci: numberCell(r[4]),
          ee: numberCell(r[5]),
          appliedTech: numberCell(r[6]),
          cs: numberCell(r[7]),
        },
      });
    }
    return checked(rows, 10);
  },
};
export default board;
