import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'fm-bench-2026',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.18423',
  feed: 'https://arxiv.org/html/2608.18423',
  terms: 'Tables 2, 4 and 7 from the FM-Bench paper (arXiv:2608.18423, CC BY 4.0).',
  headline: 'Final cumulative management score S_final on the 3-seed Solo campaign track (Table 7), with shared multi-agent Arena S_final (Table 4) and Solo std dev in stats.',
  stats: {
    soloTokensM: { name: 'Solo total tokens per campaign', unit: 'millions', note: 'Table 2 reports the mean and standard deviation over three seeds, including input, output and cache reads and writes.' },
    arenaApproxTokensM: { name: 'Approximate Arena total tokens', unit: 'millions', note: 'Table 4 marks all Arena token totals as approximate.' },
    arenaScore: { name: 'Arena League S_final (Table 4)', unit: 'score' },
    soloSd: { name: 'Solo 3-Seed Std Dev', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.18423');
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Arena results/i.test(t.caption));
    const t7 = tables.find((t) => /Table\s+7\b/i.test(t.caption) && /three seeds/i.test(t.caption));
    if (!t7) throw new Error('FM-Bench Table 7 not found');
    const t2 = tables.find((t) => /^Table 2\b/.test(t.caption) && t.rows[0]?.[2] === 'tokens (M)');
    const solo = new Map(t2?.rows.slice(1).map((r) => [r[0], r[2]]));
    const arenaTokens = new Map(t4?.rows.slice(1).map((r) => [r[1], r[5]]));
    const arenaBySeat = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows) {
        const seat = r[1]?.trim() ?? '';
        if (!seat || /seat|heuristic|anchor/i.test(seat) || isRefRow(seat)) continue;
        const sc = firstNum(r[2]);
        if (sc !== undefined) arenaBySeat.set(seat.toLowerCase(), sc);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows) {
      const seat = r[0]?.trim() ?? '';
      if (!seat || /seat|heuristic|anchor/i.test(seat) || isRefRow(seat)) continue;
      const sc = firstNum(r[1]);
      const sd = firstNum(r[2]);
      if (sc === undefined) continue;
      const arena = arenaBySeat.get(seat.toLowerCase());
      const soloUsage = solo.get(seat)?.match(/^(\d+) ± (\d+)$/);
      const arenaUsage = arenaTokens.get(seat)?.match(/^∼\s*(\d+)M$/);
      rows.push({
        model: guardSnapshot(seat),
        score: sc,
        metrics: {
          ...(soloUsage ? { soloTokensM: Number(soloUsage[1]), soloTokensMSd: Number(soloUsage[2]) } : {}),
          ...(arenaUsage ? { arenaApproxTokensM: Number(arenaUsage[1]) } : {}),
          ...(arena !== undefined ? { arenaScore: arena } : {}),
          ...(sd !== undefined ? { soloSd: sd } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
