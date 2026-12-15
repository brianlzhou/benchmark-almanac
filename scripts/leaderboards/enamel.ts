import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/q-rz/enamel';
const FEED = 'https://raw.githubusercontent.com/q-rz/enamel/main/README.md';

export default {
  benchmark: 'enamel',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the ENAMEL repository README (arXiv:2406.06647).',
  headline: 'ENAMEL code efficiency eff@1 (%) across 30 models excluding reference solutions from the repository README (reported 0 to 1 values scaled to percent).',
  stats: {
    passAtK: { name: 'pass@1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /eff@1/i.test((g[0] ?? []).join(' ')) && /pass@1/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('enamel: eff@1 table not found');
    const effIdx = t[0].findIndex((h) => /^eff@1$/i.test(cleanCell(h)));
    const passIdx = t[0].findIndex((h) => /^pass@1$/i.test(cleanCell(h)));
    if (effIdx < 0) throw new Error('enamel: eff@1 column not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 1);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name) || /^humaneval\+?$/i.test(name)) continue;
      const eff = firstNum(r[effIdx]);
      if (eff === undefined) continue;
      const pass1 = passIdx >= 0 ? firstNum(r[passIdx]) : undefined;
      rows.push({
        model: guardSnapshot(name),
        score: toPct(eff),
        ...(pass1 !== undefined ? { metrics: { passAtK: toPct(pass1) } } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`enamel: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
