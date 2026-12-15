// UBO-Bench (Taktile Labs): Ultimate Beneficial Ownership compliance checks on UK and German registers.
// Reads Section 7's 11-model comparison table (87 shared cases: 22 complex + 65 next-steps; robots.txt allows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://labs.taktile.com/benchmarks/ubo-bench';

const board: Leaderboard = {
  benchmark: 'taktile-ubo-bench',
  url: URL,
  feed: URL,
  terms: 'Taktile Labs publishes UBO-Bench results publicly on labs.taktile.com and robots.txt allows /.',
  static: 'paper',
  headline: 'Share of 87 shared cases (22 complex and 65 next-steps) fully correct under general instructions. Scores with country-specific config and rules are stored in metrics.',
  stats: {
    withCountryRules: { name: 'With country-specific rules', unit: '%', better: 'higher', note: 'Share of the 87 shared cases fully correct with country-specific config and rules.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find(
      (t) =>
        t[0]?.some((c) => /^Model$/i.test(c.text)) &&
        t[0]?.some((c) => /country specific config/i.test(c.text)) &&
        t[0]?.some((c) => /General instructions/i.test(c.text)),
    );
    if (!tbl) throw new Error('UBO-Bench model comparison table not found');
    const head = tbl[0].map((c) => c.text);
    const iModel = head.findIndex((h) => /^Model$/i.test(h));
    const iRules = head.findIndex((h) => /country specific config/i.test(h));
    const iGen = head.findIndex((h) => /General instructions/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[iModel]?.text ?? '').replace(/^\d+\s+/, '').trim();
      const gen = num(r[iGen]?.text);
      const rules = num(r[iRules]?.text);
      if (!model || gen === undefined) continue;
      rows.push({
        model,
        score: gen,
        setting: 'general instructions',
        ...(rules !== undefined ? { metrics: { withCountryRules: rules } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`UBO-Bench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
