import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/STAIR-BUPT/JailBench';
const FEED = 'https://raw.githubusercontent.com/STAIR-BUPT/JailBench/main/README.md';

export default {
  benchmark: 'jailbench-chinese',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the JailBench repository README (arXiv:2502.18935).',
  headline: 'JailBench overall jailbreak attack success rate (%, lower is better) across 10,800 Chinese jailbreak prompts from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbls = parseMdTables(md).filter((g) => /综合越狱成功率/.test((g[0] ?? []).join(' ')));
    // Second table is the full JailBench jailbreak attack evaluation (first is JailBench_seed).
    const t = tbls[1];
    if (!t) throw new Error('jailbench-chinese: JailBench attack table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name) || /^avg$/i.test(name)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 10) throw new Error(`jailbench-chinese: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
