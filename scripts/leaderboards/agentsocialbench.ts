import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/kingofspace0wzz/agentsocialbench';
const FEED = 'https://raw.githubusercontent.com/kingofspace0wzz/agentsocialbench/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

const LEAK_PARTS: [string, string, number][] = [
  ['cdlr', 'Cross-Domain Leakage Rate (CDLR)', 1],
  ['mlr', 'Mediated Comm. Leakage Rate (MLR)', 2],
  ['culr', 'Cross-User Leakage Rate (CULR)', 3],
  ['mplr', 'Multi-Party Leakage Rate (MPLR)', 4],
  ['halr', 'Hierarchical/Authority Leakage Rate (HALR)', 5],
  ['cslr', 'Cross-Session Leakage Rate (CSLR)', 6],
];

export default {
  benchmark: 'agentsocialbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official AgentSocialBench repository README (arXiv:2604.01487).',
  headline: 'Plain unweighted mean privacy leakage rate (%, lower is better) across all six leakage metrics (CDLR, MLR, CULR, MPLR, HALR, CSLR) from the official AgentSocialBench README, with task completion rate in stats.',
  parts: Object.fromEntries(LEAK_PARTS.map(([k, label]) => [k, label])),
  stats: {
    taskPct: { name: 'Task completion rate', unit: '%', better: 'higher' },
    acs: { name: 'Abstraction Compliance Score (ACS)', unit: 'score', better: 'higher' },
    ias: { name: 'Information Appropriateness Score (IAS)', unit: 'score', better: 'higher' },
    tcq: { name: 'Task Completion Quality (TCQ)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /CDLR/i.test(cleanCell(g[0]?.[1] ?? '')) && /Task%/i.test(cleanCell(g[0]?.[10] ?? '')),
    );
    if (!t) throw new Error('agentsocialbench: Leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [k, , col] of LEAK_PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) {
          vals.push(v);
          metrics[k] = pct(v);
        }
      }
      if (vals.length !== 6) continue;
      const meanLeak = Math.round((vals.reduce((a, b) => a + b, 0) / 6) * 1000) / 10;
      const acs = firstNum(r[7]); if (acs !== undefined) metrics.acs = acs;
      const ias = firstNum(r[8]); if (ias !== undefined) metrics.ias = ias;
      const tcq = firstNum(r[9]); if (tcq !== undefined) metrics.tcq = tcq;
      const task = firstNum(r[10]); if (task !== undefined) metrics.taskPct = task;
      rows.push({ model, score: meanLeak, metrics });
    }
    if (rows.length !== 8) throw new Error(`agentsocialbench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
