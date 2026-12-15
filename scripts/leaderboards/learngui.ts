import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, fetchFirstOk, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/lgy0404/LearnAct';
const FEED = 'https://raw.githubusercontent.com/lgy0404/LearnAct/master/README.md';

export default {
  benchmark: 'learngui',
  static: 'paper',
  harnesses: 'system',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the LearnAct repository README (arXiv:2504.13805).',
  headline: 'LearnGUI-Online mobile GUI agent success rate (%) across 101 online tasks from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const { text: md } = await fetchFirstOk([
      FEED,
      'https://raw.githubusercontent.com/lgy0404/LearnAct/main/README.md',
    ]);
    const t = parseMdTables(md).find((g) => /learngui-online sr/i.test((g[0] ?? []).join(' ')));
    if (!t) throw new Error('learngui: LearnGUI-Online SR table not found');
    const srIdx = t[0].findIndex((h) => /learngui-online sr/i.test(cleanCell(h)));
    if (srIdx < 0) throw new Error('learngui: SR column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name)) continue;
      const sr = firstNum(r[srIdx]);
      if (sr === undefined) continue;
      let harness: string | undefined;
      let setting: string | undefined;
      const m = name.match(/^(.+?)\s*\+\s*(0-shot|LearnAct)$/i);
      if (m) {
        name = m[1].trim();
        if (/^learnact$/i.test(m[2])) harness = 'LearnAct';
        else setting = m[2].trim();
      }
      const size = cleanCell(r[2] ?? '').match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        ...(size ? { params: Number(size[1]) } : {}),
        model: guardSnapshot(name),
        score: round(sr, 1),
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`learngui: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
