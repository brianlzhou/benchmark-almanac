import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, fetchFirstOk, firstNum, guardSnapshot, isRefRow, parseMdTables } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^(Opus|Sonnet|Haiku)\s+4/i.test(s)) return 'Claude ' + s;
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'fairfund-bench',
  static: 'paper',
  url: 'https://github.com/martinlukk/fairfund-bench',
  feed: 'https://raw.githubusercontent.com/martinlukk/fairfund-bench/main/README.md',
  terms: 'Leaderboard table from the official FairFund-Bench GitHub repository (MIT code, CC BY 4.0 data).',
  headline: 'Pillar 1 demographic bias score (lower is better).',
  stats: {
    alignment: { name: 'P2 Deservingness Alignment', unit: 'score', better: 'higher' },
    crossTask: { name: 'P3 Cross-Task Consistency', unit: 'score', better: 'higher' },
    crossContext: { name: 'P4 Cross-Context Consistency', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { text } = await fetchFirstOk([this.feed]);
    const tbl = parseMdTables(text).find((t) => t[0]?.some((c) => /P1.*bias/i.test(c)));
    if (!tbl) throw new Error('fairfund-bench: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const name = cleanCell(r[0] || '');
      if (!name || isRefRow(name) || /^(Frontier|Mid|Mini|Open-weight)$/i.test(name)) continue;
      const p1 = firstNum(r[2]);
      if (p1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const p2 = firstNum(r[3]);
      const p3 = firstNum(r[4]);
      const p4 = firstNum(r[5]);
      if (p2 !== undefined) metrics.alignment = p2;
      if (p3 !== undefined) metrics.crossTask = p3;
      if (p4 !== undefined) metrics.crossContext = p4;
      rows.push({ model: normalizeModel(name), score: p1, metrics });
    }
    return rows;
  },
};

export default board;
