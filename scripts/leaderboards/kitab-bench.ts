import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/mbzuai-oryx/KITAB-Bench';
const FEED = 'https://raw.githubusercontent.com/mbzuai-oryx/KITAB-Bench/main/README.md';

export default {
  benchmark: 'kitab-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the KITAB-Bench repository README (arXiv:2502.14949).',
  headline: 'KITAB-Bench Arabic OCR character error rate (CER %, lower is better) from the repository README, with table recognition TEDS and chart SCRM in stats.',
  stats: {
    teds: { name: 'Table recognition (TEDS)', unit: '%', better: 'higher' },
    scrm: { name: 'Charts-to-data (SCRM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /cer%/i.test((g[0] ?? []).join(' ')) && /teds%/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('kitab-bench: CER/TEDS/SCRM table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const cer = firstNum(r[1]);
      if (cer === undefined) continue;
      const metrics: Record<string, number> = {};
      const teds = firstNum(r[2]); if (teds !== undefined) metrics.teds = round(teds, 1);
      const scrm = firstNum(r[3]); if (scrm !== undefined) metrics.scrm = round(scrm, 1);
      rows.push({
        model: guardSnapshot(name),
        score: round(cer, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 3) throw new Error(`kitab-bench: expected >=3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
