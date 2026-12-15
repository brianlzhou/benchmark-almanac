import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/infinimind-inc/naru_benchmark';
const FEED = 'https://raw.githubusercontent.com/infinimind-inc/naru_benchmark/main/README.md';

export default {
  benchmark: 'naru',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official NARU Benchmark repository README (arXiv:2608.13210).',
  headline: 'Overall accuracy (%) on the full 1,481-question NARU Japanese narrative and cultural multimodal video benchmark from the official repository README.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Parameters/i.test(cleanCell(g[0]?.[1] ?? '')) && /Accuracy/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('naru: benchmark results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const base = cleanCell(r[0] ?? '').replace(/^Qwen3VL$/i, 'Qwen3-VL');
      if (!base || isRefRow(base)) continue;
      const param = cleanCell(r[1] ?? '');
      const fullName = param && !/^[—-]+$/.test(param) && !new RegExp(param.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(base)
        ? `${base}-${param}`
        : base;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const size = param.match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({ model: guardSnapshot(fullName), score, ...(size ? { params: Number(size[1]) } : {}) });
    }
    if (rows.length !== 7) throw new Error(`naru: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
