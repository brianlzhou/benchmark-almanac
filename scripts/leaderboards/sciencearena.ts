import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const EXAMS = [
  ['ibo25', 'IBO 2025', 453],
  ['apho25', 'APhO 2025', 30],
  ['eupho25', 'EuPhO 2025', 30],
  ['usnco25', 'USNCO 2025', 100],
  ['ipho25', 'IPhO 2025', 30],
  ['icho25', 'IChO 2025', 60],
  ['cpho25', 'CPhO 2025', 320],
  ['ccho25', 'CChO 2025', 100],
  ['incho26', 'INChO 2026', 106],
  ['nbpho26', 'NBPhO 2026', 72],
  ['usapho26', 'USAPhO 2026', 150],
  ['ipho26', 'IPhO 2026', 30],
  ['icho26', 'IChO 2026', 60],
] as const;

const board: Leaderboard = {
  benchmark: 'sciencearena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.30517',
  feed: 'https://arxiv.org/html/2608.30517',
  terms: 'Table 6 from the ScienceArena paper (arXiv:2608.30517, CC BY 4.0).',
  headline: 'Weighted average normalized score across 13 international and national physics, chemistry, and biology olympiad exams.',
  parts: Object.fromEntries(EXAMS.map(([k, name]) => [k, name])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.30517');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /thirteen olympiad-style/i.test(t.caption));
    if (!tbl) throw new Error('ScienceArena Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Contest\b/i.test(raw) || isRefRow(raw)) continue;
      const weighted = firstNum(r[14]);
      if (weighted === undefined) continue;
      const cleaned = raw
        .replace(/\s*\(\d{2}-\d{2}\)\s*$/i, '')
        .replace(/^DeepSeekV4-/i, 'DeepSeek-V4-')
        .replace(/^Gemini3\.5-/i, 'Gemini 3.5 ')
        .trim();
      const metrics: Record<string, number> = {};
      EXAMS.forEach(([k, , maxScore], i) => {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[k] = round((v / maxScore) * 100, 1);
      });
      rows.push({
        model: guardSnapshot(cleaned),
        score: weighted,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
