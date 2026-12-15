import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

// Exact checkpoint from Section 5: Qwen3-Coder-30B-A3B-Instruct
const CHECKPOINTS: Record<string, string> = {
  'Qwen3-Coder-30B': 'Qwen3-Coder-30B-A3B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'schemagui',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.22390',
  feed: 'https://arxiv.org/html/2608.22390',
  terms: 'Table 1 from the SchemaGUI paper (arXiv:2608.22390, CC BY 4.0).',
  headline: 'Overall bilingual GUI Score across all 12,000 instances, computed as the exact mean of the equal-sized English and Chinese macro-averages.',
  parts: {
    en: 'English',
    zh: 'Chinese',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.22390');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Main GUI Score results/i.test(t.caption));
    if (!tbl) throw new Error('SchemaGUI Table 1 not found');
    const byModel = new Map<string, { en?: number; zh?: number }>();
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      const lang = r[1]?.trim().toUpperCase() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const overall = firstNum(r[8]);
      if (overall === undefined || (lang !== 'EN' && lang !== 'ZH')) continue;
      const cur = byModel.get(raw) ?? {};
      if (lang === 'EN') cur.en = overall;
      else cur.zh = overall;
      byModel.set(raw, cur);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, vals] of byModel) {
      if (vals.en === undefined || vals.zh === undefined) continue;
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: round((vals.en + vals.zh) / 2, 2),
        metrics: { en: vals.en, zh: vals.zh },
      });
    }
    return rows;
  },
};

export default board;
