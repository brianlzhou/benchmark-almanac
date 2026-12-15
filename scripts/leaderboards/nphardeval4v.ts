// NPHardEval4V: multimodal reasoning across P, NP-Complete, and NP-Hard computational complexity classes.
// Reads the live leaderboard Markdown table in the official GitHub repository README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://github.com/lizhouf/NPHardEval4V#leaderboard';
const FEED = 'https://raw.githubusercontent.com/lizhouf/NPHardEval4V/main/README.md';

const board: Leaderboard = {
  benchmark: 'nphardeval4v',
  url: PAGE,
  feed: FEED,
  headline: 'Plain mean of aggregated reasoning accuracy across P, NP-Complete, and NP-Hard problem classes, scaled to percent.',
  terms: 'Published publicly by the NPHardEval4V authors on GitHub under the repository Apache-2.0 badge.',
  parts: {
    aaP: { name: 'P (AA)', group: 'Complexity', unit: '%' },
    aaNpc: { name: 'NP-Complete (AA)', group: 'Complexity', unit: '%' },
    aaNph: { name: 'NP-Hard (AA)', group: 'Complexity', unit: '%' },
  },
  stats: {
    er: { name: 'Instruction-following effective rate', unit: '%', better: 'higher' },
    ra: { name: 'Recognition accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('AA P') && t[0]?.includes('AA NP-Hard'));
    if (!table) throw new Error('NPHardEval4V leaderboard table missing');
    const head = table[0];
    const erCol = head.indexOf('ER');
    const pCol = head.indexOf('AA P');
    const npcCol = head.indexOf('AA NP-Complete');
    const nphCol = head.indexOf('AA NP-Hard');
    const raCol = head.indexOf('RA');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.trim();
      const aaP = num(r[pCol]);
      const aaNpc = num(r[npcCol]);
      const aaNph = num(r[nphCol]);
      if (!rawModel || aaP === undefined || aaNpc === undefined || aaNph === undefined) continue;
      const metrics: Record<string, number> = {
        aaP: aaP * 100,
        aaNpc: aaNpc * 100,
        aaNph: aaNph * 100,
      };
      const er = erCol >= 0 ? num(r[erCol]) : undefined;
      const ra = raCol >= 0 ? num(r[raCol]) : undefined;
      if (er !== undefined) metrics.er = er * 100;
      if (ra !== undefined) metrics.ra = ra * 100;
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score: ((aaP + aaNpc + aaNph) / 3) * 100,
        metrics,
      });
    }
    return checkedRows(rows, 5, 'NPHardEval4V');
  },
};

export default board;
