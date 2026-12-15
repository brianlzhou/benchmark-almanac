import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/LiAuto-DSR/GeoGramBench';
const FEED = 'https://raw.githubusercontent.com/LiAuto-DSR/GeoGramBench/main/README.md';

export default {
  benchmark: 'geogrambench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the GeoGramBench repository README (arXiv:2505.17653).',
  headline: 'GeoGramBench overall accuracy (%) across primitive, compositional, and abstract geometric diagram reasoning from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /primitive/i.test((g[0] ?? []).join(' ')) && /compositional/i.test((g[0] ?? []).join(' ')) && /\ball\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('geogrambench: ALL results table not found');
    const allIdx = t[0].findIndex((h) => /^all$/i.test(cleanCell(h)));
    if (allIdx < 0) throw new Error('geogrambench: ALL column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[allIdx]);
      if (score === undefined) continue;
      name = name.replace(/^GPT-(o[134](?:-(?:mini|preview))?)$/i, '$1');
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 10) throw new Error(`geogrambench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
