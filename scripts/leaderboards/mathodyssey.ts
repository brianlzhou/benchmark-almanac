// MathOdyssey evaluates mathematical problem-solving across high school, university, and Olympiad levels.
// Table 3 of arXiv:2406.18321 reports overall accuracy (%) and difficulty splits across 8 frontier models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2406.18321';

const optNum = (s: string) => {
  const cleaned = s.replace(/[%\s,]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '–' || cleaned === '—') return Number.NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'mathodyssey',
  static: 'paper',
  url: 'https://arxiv.org/abs/2406.18321',
  feed,
  terms: 'The authors publish Table 3 on arXiv. https://arxiv.org/abs/2406.18321',
  aliases: {
    'GPT-4 Turbo': 'gpt-4-turbo-apr-2024',
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-3.5 Turbo': 'gpt-3-5-turbo-jan-2024',
    'Gemini 1.5 Pro': 'gemini-1-5-pro-may-2024',
    'Claude 3 Opus': 'claude-3-opus',
    'Llama-3-70B': 'llama-3-70b',
    'DBRX-Instruct': 'dbrx',
  },
  parts: {
    olympiad: { name: 'Olympiad-level', group: 'Level' },
    highSchool: { name: 'High School', group: 'Level' },
    university: { name: 'University-level', group: 'Level' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t3 = tables.find((t) =>
      t[0]?.some((c) => /Olympiad/i.test(c)) &&
      t[0]?.some((c) => /High School/i.test(c)) &&
      t[0]?.some((c) => /Overall/i.test(c)),
    );
    if (!t3) throw new Error('Missing MathOdyssey Table 3');

    const rows: LeaderboardRow[] = [];
    let prefix = '';
    for (const cells of t3.slice(1)) {
      const raw = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!raw) continue;
      const overall = optNum(cells[4] ?? '');
      if (!Number.isFinite(overall)) {
        prefix = raw;
        continue;
      }
      const model = raw.startsWith('-') && prefix ? `${prefix} ${raw.replace(/^-+/, '').trim()}` : raw;
      const metrics: Record<string, number> = {};
      const olympiad = optNum(cells[1] ?? '');
      const highSchool = optNum(cells[2] ?? '');
      const university = optNum(cells[3] ?? '');
      if (Number.isFinite(olympiad)) metrics.olympiad = olympiad;
      if (Number.isFinite(highSchool)) metrics.highSchool = highSchool;
      if (Number.isFinite(university)) metrics.university = university;
      rows.push({ model, score: overall, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
