import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/prdeepakbabu/ProfASR-Bench';
const FEED = 'https://raw.githubusercontent.com/prdeepakbabu/ProfASR-Bench/main/README.md';

export default {
  benchmark: 'profasr-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ProfASR-Bench repository README (arXiv:2512.23686).',
  headline: 'Overall zero-context word error rate (WER, %, lower is better) across Financial, Legal, Medical, and Technical domains from the official ProfASR-Bench README.',
  parts: {
    financial: 'Financial WER',
    legal: 'Legal WER',
    medical: 'Medical WER',
    technical: 'Technical WER',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Financial$/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('profasr-bench: Overall WER table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fin = firstNum(r[2]); if (fin !== undefined) metrics.financial = fin;
      const leg = firstNum(r[3]); if (leg !== undefined) metrics.legal = leg;
      const med = firstNum(r[4]); if (med !== undefined) metrics.medical = med;
      const tec = firstNum(r[5]); if (tec !== undefined) metrics.technical = tec;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 4) throw new Error(`profasr-bench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
