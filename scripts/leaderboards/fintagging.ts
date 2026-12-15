import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/The-FinAI/FinTagging';
const FEED = 'https://raw.githubusercontent.com/The-FinAI/FinTagging/main/README.md';

export default {
  benchmark: 'fintagging',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the FinTagging repository README (arXiv:2505.20650).',
  headline: 'FinTagging overall XBRL financial tagging Macro F1 (%) from the repository README (reported 0 to 1 values scaled to percent).',
  stats: {
    microF1: { name: 'Micro F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseHtmlTables(md).find(
      (g) => /macro f1/i.test((g[0] ?? []).join(' ')) && /micro f1/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('fintagging: Overall Performance table not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7) continue;
      const microF1 = firstNum(r[r.length - 1]);
      const macroF1 = firstNum(r[r.length - 4]);
      const name = cleanCell(r[r.length - 7] ?? '');
      if (!name || isRefRow(name) || macroF1 === undefined) continue;
      const metrics: Record<string, number> = {};
      if (microF1 !== undefined) metrics.microF1 = toPct(microF1);
      rows.push({
        model: guardSnapshot(name),
        score: toPct(macroF1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`fintagging: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
