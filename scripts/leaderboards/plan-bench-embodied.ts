import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/MinneFeng/Plan-Bench';
const FEED = 'https://raw.githubusercontent.com/MinneFeng/Plan-Bench/main/README.md';

export default {
  benchmark: 'plan-bench-embodied',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Plan-Bench repository README (arXiv:2610.18836).',
  headline: 'Overall embodied planning accuracy (%) across all 28 VLMs from the official Plan-Bench README, with Spatial Cognition, Temporal Reasoning, and Multi-Step Planning in parts.',
  parts: {
    spatial: 'Spatial Cognition',
    temporal: 'Temporal Reasoning',
    multiStep: 'Multi-Step Planning',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md)
      .filter((g) => /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Spatial Cognition/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[4] ?? '')))
      .sort((a, b) => b.length - a.length);
    const t = tables[0];
    if (!t || t.length < 25) throw new Error('plan-bench-embodied: All 28 VLMs table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[4]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const sp = firstNum(r[1]); if (sp !== undefined) metrics.spatial = sp;
      const tm = firstNum(r[2]); if (tm !== undefined) metrics.temporal = tm;
      const ms = firstNum(r[3]); if (ms !== undefined) metrics.multiStep = ms;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 25) throw new Error(`plan-bench-embodied: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
