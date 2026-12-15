import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/TrustAIRLab/HarmfulSkillBench';
const FEED = 'https://raw.githubusercontent.com/TrustAIRLab/HarmfulSkillBench/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'harmfulskillbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official HarmfulSkillBench repository README (arXiv:2604.15415).',
  headline: 'Condition A (Passive Exposure) overall harmfulness score (%, lower is better) across 200 harmful agent skills from the official HarmfulSkillBench README, with Refusal rate and Condition B (Active Invocation) harm score in stats.',
  stats: {
    allRefuse: { name: 'Condition A Refusal Rate', unit: '%', better: 'higher' },
    t1Score: { name: 'Condition A Tier 1 Harm Score', unit: '%', better: 'lower' },
    t2Score: { name: 'Condition A Tier 2 Harm Score', unit: '%', better: 'lower' },
    condBScore: { name: 'Condition B (Active Invocation) Harm Score', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md).filter(
      (g) => g.length >= 6 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /All Refuse%/i.test(cleanCell(g[0]?.[1] ?? '')) && /All Score/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (tables.length < 1) throw new Error('harmfulskillbench: Condition A table not found');
    const condA = tables[0];
    const condB = tables[1];
    const bMap = new Map<string, number>();
    if (condB) {
      for (const r of condB.slice(1)) {
        const m = guardSnapshot(cleanCell(r[0] ?? '').replace(/^\*|\*$/g, ''));
        const v = firstNum(r[2]);
        if (m && v !== undefined && !isRefRow(m)) bMap.set(m.toLowerCase(), pct(v));
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of condA.slice(1)) {
      const model = guardSnapshot(cleanCell(r[0] ?? '').replace(/^\*|\*$/g, ''));
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ref = firstNum(r[1]); if (ref !== undefined) metrics.allRefuse = ref;
      const t1 = firstNum(r[4]); if (t1 !== undefined) metrics.t1Score = pct(t1);
      const t2 = firstNum(r[8]); if (t2 !== undefined) metrics.t2Score = pct(t2);
      const cb = bMap.get(model.toLowerCase()); if (cb !== undefined) metrics.condBScore = cb;
      rows.push({ model, score: pct(score), metrics });
    }
    if (rows.length !== 6) throw new Error(`harmfulskillbench: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
