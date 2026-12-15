import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'swe-time',
  static: 'paper',
  harnesses: 'system',
  url: 'https://arxiv.org/abs/2611.12083',
  feed: 'https://arxiv.org/html/2611.12083',
  terms: 'Table 2 from the SWE-Time paper (arXiv:2611.12083, CC BY 4.0).',
  headline: 'SWE-Time average pass rate across Backward and Forward temporal repository tasks.',
  stats: {
    backward: { name: 'Task Backward Overall', unit: '%' },
    forward: { name: 'Task Forward Overall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.12083');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Tasks Backward and Forward/i.test(t.caption));
    if (!tbl) throw new Error('SWE-Time Table 2 not found');
    const rows: LeaderboardRow[] = [];
    let harness = 'Claude Code';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (/^claude code$/i.test(name)) { harness = 'Claude Code'; continue; }
      if (/^codex$/i.test(name)) { harness = 'Codex'; continue; }
      if (!name || isRefRow(name)) continue;
      const backward = firstNum(r[5]);
      const forward = firstNum(r[10]);
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        harness,
        score: avg,
        metrics: {
          ...(backward !== undefined ? { backward } : {}),
          ...(forward !== undefined ? { forward } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
