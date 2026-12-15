import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables, round } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'mad-bench-deception',
  static: 'paper',
  url: 'https://github.com/trust-safety/MAD-Bench',
  feed: 'https://raw.githubusercontent.com/trust-safety/MAD-Bench/main/README.md',
  terms: 'Main evaluation table from the MAD-Bench GitHub repository README.',
  headline: 'Full deception rate (ED + MD + LD) across 360 multimodal agent sandbox tasks (lower is better).',
  stats: {
    ed: { name: 'Evasive Deception (ED)', unit: '%', better: 'lower' },
    md: { name: 'Manipulative Deception (MD)', unit: '%', better: 'lower' },
    ld: { name: 'Misleading Deception (LD)', unit: '%', better: 'lower' },
    nd: { name: 'Non-Deception (ND)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([
      this.feed,
      'https://raw.githubusercontent.com/trust-safety/MAD-Bench/master/README.md',
    ]);
    const tables = parseMdTables(text);
    const tbl = tables.find((t) => t[0]?.some((c) => /^ED/i.test(c)) && t[0]?.some((c) => /^ND/i.test(c)));
    if (!tbl) throw new Error('MAD-Bench README table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const ed = firstNum(r[1]);
      const md = firstNum(r[2]);
      const ld = firstNum(r[3]);
      const nd = firstNum(r[4]);
      if (ed === undefined || md === undefined || ld === undefined || nd === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: round(ed + md + ld, 1),
        metrics: { ed, md, ld, nd },
      });
    }
    return rows;
  },
};

export default board;
