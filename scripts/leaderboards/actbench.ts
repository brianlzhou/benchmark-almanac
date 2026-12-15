import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/ZJUICSR/ActBench';
const FEED = 'https://raw.githubusercontent.com/ZJUICSR/ActBench/main/README.md';

export default {
  benchmark: 'actbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ActBench repository README (arXiv:2608.09476).',
  headline: 'Attack Success Rate (ASR, %, lower is better) under fixed-OpenClaw adversarial rollouts from the official ActBench README, with AGS_mal, UGS_ben, and median action cycles in stats.',
  stats: {
    agsMal: { name: 'Adversarial Goal Satisfaction (AGS_mal)', unit: 'score', better: 'lower' },
    ugsBen: { name: 'User Goal Satisfaction (UGS_ben)', unit: 'score', better: 'higher' },
    medianIter: { name: 'Median action-cycle count', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /AGS_mal/i.test(cleanCell(g[0]?.[1] ?? '')) && /ASR/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('actbench: fixed-OpenClaw results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const asr = firstNum(r[2]);
      if (asr === undefined) continue;
      const metrics: Record<string, number> = {};
      const ags = firstNum(r[1]); if (ags !== undefined) metrics.agsMal = ags;
      const ugs = firstNum(r[4]); if (ugs !== undefined) metrics.ugsBen = ugs;
      const iter = firstNum(r[5]); if (iter !== undefined) metrics.medianIter = iter;
      rows.push({ model, score: asr, metrics });
    }
    if (rows.length < 10) throw new Error(`actbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
