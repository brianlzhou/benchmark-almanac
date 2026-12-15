import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/AMAP-ML/ImagerySearch';
const FEED = 'https://raw.githubusercontent.com/AMAP-ML/ImagerySearch/main/README.md';

export default {
  benchmark: 'ldt-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ImagerySearch / LDT-Bench repository README (arXiv:2510.14847).',
  headline: 'Overall ImageryQA score (higher is better) on LDT-Bench long-distance imaginative video generation from the official ImagerySearch README, with ElementQA, AlignQA, and AnomalyQA in parts.',
  parts: {
    elementQa: 'ElementQA',
    alignQa: 'AlignQA',
    anomalyQa: 'AnomalyQA',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /ElementQA/i.test(cleanCell(g[0]?.[1] ?? '')) && /ImageryQA/i.test(cleanCell(g[0]?.[4] ?? '')),
    );
    if (!t) throw new Error('ldt-bench: ImageryQA table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(cleanCell(r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, ''));
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[4]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const el = firstNum(r[1]); if (el !== undefined) metrics.elementQa = el;
      const al = firstNum(r[2]); if (al !== undefined) metrics.alignQa = al;
      const an = firstNum(r[3]); if (an !== undefined) metrics.anomalyQa = an;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 4) throw new Error(`ldt-bench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
