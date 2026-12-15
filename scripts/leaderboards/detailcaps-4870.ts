import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/foundation-multimodal-models/CAPTURE';
const FEED = 'https://raw.githubusercontent.com/foundation-multimodal-models/CAPTURE/main/README.md';

export default {
  benchmark: 'detailcaps-4870',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the CAPTURE repository README (arXiv:2405.19092).',
  headline: 'DetailCaps-4870 detailed image captioning CAPTURE score (0 to 100, higher is better) from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /capture/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('detailcaps-4870: CAPTURE table not found');
    const capIdx = t[0].findIndex((h) => /^capture$/i.test(cleanCell(h)));
    if (capIdx < 0) throw new Error('detailcaps-4870: CAPTURE column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum((r[capIdx] ?? '').replace(/\$/g, ''));
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 8) throw new Error(`detailcaps-4870: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
