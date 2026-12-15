import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/WebChoreArena/WebChoreArena';
const FEED = 'https://raw.githubusercontent.com/WebChoreArena/WebChoreArena/main/README.md';

export default {
  benchmark: 'webchorearena',
  static: 'paper',
  harnesses: 'system',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the WebChoreArena repository README (arXiv:2506.01952).',
  headline: 'WebChoreArena overall task success rate (%) across Shopping, Admin, Reddit, GitLab, and cross-site tasks from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /shopping/i.test((g[0] ?? []).join(' ')) && /gitlab/i.test((g[0] ?? []).join(' ')) && /overall/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('webchorearena: Overall results table not found');
    const ovIdx = t[0].findIndex((h) => /^overall$/i.test(cleanCell(h)));
    if (ovIdx < 0) throw new Error('webchorearena: Overall column not found');

    const rows: LeaderboardRow[] = [];
    let curHarness = '';
    for (const r of t.slice(1)) {
      const hCell = cleanCell(r[0] ?? '');
      if (hCell) curHarness = hCell;
      let name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[ovIdx]);
      if (score === undefined) continue;
      if (/GPT-4o \(2024-05-13\)/i.test(name)) name = 'gpt-4o-2024-05-13';
      else if (/claude-3-7-sonnet-20250219/i.test(name)) name = 'claude-3-7-sonnet-20250219';
      else if (/Gemini 2\.5 Pro \(preview-03-25\)/i.test(name)) name = 'Gemini 2.5 Pro (Mar 2025)';
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 1),
        ...(curHarness ? { harness: curHarness } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`webchorearena: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
