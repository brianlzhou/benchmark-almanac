import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/CS-EVAL/CS-Eval';
const FEED = 'https://raw.githubusercontent.com/CS-EVAL/CS-Eval/main/README.md';

export default {
  benchmark: 'cs-eval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the CS-Eval repository README (arXiv:2411.16239).',
  headline: 'CS-Eval overall bilingual cybersecurity score (%) across 11 categories from the repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /^model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /overall score/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('cs-eval: Overall Score table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      if (/^GPT4-8K$/i.test(name)) name = 'GPT-4';
      else if (/^GPT3\.5-Turbo-16K$/i.test(name)) name = 'GPT-3.5-Turbo';
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      rows.push({ model: guardSnapshot(name), score: round(score, 2) });
    }
    if (rows.length < 8) throw new Error(`cs-eval: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
