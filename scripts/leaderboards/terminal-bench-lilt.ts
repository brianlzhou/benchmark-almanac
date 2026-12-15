import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const LANGS = [
  ['ar', 'Arabic'],
  ['cs', 'Czech'],
  ['de', 'German'],
  ['es', 'Spanish'],
  ['hi', 'Hindi'],
  ['ja', 'Japanese'],
  ['ko', 'Korean'],
  ['sr', 'Serbian'],
  ['tr', 'Turkish'],
  ['zh', 'Chinese'],
] as const;

const board: Leaderboard = {
  benchmark: 'terminal-bench-lilt',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.28641',
  feed: 'https://arxiv.org/html/2608.28641',
  terms: 'Table 4 from the Terminal-Bench-LILT paper (arXiv:2608.28641, CC BY 4.0).',
  headline: 'Overall task pass rate across all 300 tasks, computed as the exact mean of the ten equal-sized 30-task language pass rates.',
  parts: Object.fromEntries(LANGS),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.28641');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Per-language pass rates/i.test(t.caption));
    if (!tbl) throw new Error('Terminal-Bench-LILT Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^σ/i.test(name) || isRefRow(name)) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      LANGS.forEach(([k], i) => {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) {
          vals.push(v);
          metrics[k] = v;
        }
      });
      if (vals.length !== LANGS.length) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
