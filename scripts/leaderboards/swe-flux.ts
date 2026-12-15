import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const REPOS = [
  ['keras', 'Keras'],
  ['sympy', 'Sympy'],
  ['telegramBot', 'Telegram-bot'],
  ['cfnlint', 'Cfnlint'],
  ['faker', 'Faker'],
  ['matplotlib', 'Matplotlib'],
  ['pybamm', 'Pybamm'],
  ['xarray', 'Xarray'],
  ['pythonControl', 'Python-control'],
  ['qtile', 'Qtile'],
  ['reflex', 'Reflex'],
  ['ytDlp', 'Yt-dlp'],
] as const;

const board: Leaderboard = {
  benchmark: 'swe-flux',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.28449',
  feed: 'https://arxiv.org/html/2609.28449',
  terms: 'Table VI from the SWE-Flux paper (arXiv:2609.28449, CC BY 4.0).',
  headline: 'Overall evaluation accuracy across 480 dynamic execution reasoning questions spanning 12 Python repositories.',
  parts: Object.fromEntries(REPOS),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.28449');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /TABLE\s+VI\b/i.test(t.caption) && /per Repository/i.test(t.caption));
    if (!tbl) throw new Error('SWE-Flux Table VI not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const overall = firstNum(r[13]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      REPOS.forEach(([k], i) => {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({
        model: guardSnapshot(name),
        score: overall,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
