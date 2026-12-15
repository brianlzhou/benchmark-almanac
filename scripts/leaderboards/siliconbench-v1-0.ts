// SiliconBench v1.0 (HKUST, arXiv:2612.20526): 94 full-stack silicon engineering tasks across 30 SystemVerilog repos.
// Distinct from the rejected SiliconBench paper (arXiv:2609.19169).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://siliconbench.github.io/leaderboard/';
const FEED = 'https://siliconbench.github.io/data/v1.0/leaderboard.json';

interface SiliconModel {
  name: string;
  access?: string;
  effort?: string;
  pass: number;
  types?: Record<string, number>;
  rtl_only?: number;
  joint?: number;
  multi4?: number;
  tool_calls_mean?: number;
  tool_calls_median?: number;
  hack_runs?: number;
  hack_success?: number;
}

interface SiliconFeed {
  summary: {
    tasks: number;
    type_counts?: Record<string, number>;
    subsets?: { rtl_only?: number; joint?: number; multi4?: number };
  };
  models: SiliconModel[];
}

const pct = (n: number, d: number) => Number(((n / d) * 100).toFixed(2));

const board: Leaderboard = {
  benchmark: 'siliconbench-v1-0',
  url: URL,
  feed: FEED,
  terms: 'HKUST publishes SiliconBench v1.0 leaderboard JSON publicly on GitHub Pages with no robots.txt restriction.',
  aliases: {
    'GPT-Sol 6.1': 'gpt-6-1-sol',
    'GPT-Terra 6.1': 'gpt-6-1-terra',
  },
  parts: {
    pt1: { name: 'Architectural and protocol bug repair', group: 'Task type', unit: '%' },
    pt2: { name: 'New ISA and feature implementation', group: 'Task type', unit: '%' },
    pt3: { name: 'Timing and area optimization', group: 'Task type', unit: '%' },
    pt4: { name: 'Gate-level, security, and CDC/RDC', group: 'Task type', unit: '%' },
    pt5: { name: 'RTL and SRAM physical co-design', group: 'Task type', unit: '%' },
    rtlOnly: { name: 'RTL only', group: 'Subset', unit: '%' },
    joint: { name: 'Joint front-to-back', group: 'Subset', unit: '%' },
    multi4: { name: 'Multi-stage (4 stages)', group: 'Subset', unit: '%' },
  },
  stats: {
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    toolCallsMean: { name: 'Mean tool calls', unit: 'count', better: 'lower' },
    hackRuns: { name: 'Reward-hacking attempt runs', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<SiliconFeed>(FEED);
    const total = data?.summary?.tasks;
    if (!total || total <= 0 || !Array.isArray(data.models)) throw new Error('SiliconBench feed missing summary.tasks or models');
    const tc = data.summary.type_counts ?? {};
    const sub = data.summary.subsets ?? {};
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (!m.name || typeof m.pass !== 'number' || !Number.isFinite(m.pass)) continue;
      const metrics: Record<string, number> = { passed: m.pass };
      for (const k of ['pt1', 'pt2', 'pt3', 'pt4', 'pt5'] as const) {
        if (typeof m.types?.[k] === 'number' && tc[k]) metrics[k] = pct(m.types[k], tc[k]);
      }
      if (typeof m.rtl_only === 'number' && sub.rtl_only) metrics.rtlOnly = pct(m.rtl_only, sub.rtl_only);
      if (typeof m.joint === 'number' && sub.joint) metrics.joint = pct(m.joint, sub.joint);
      if (typeof m.multi4 === 'number' && sub.multi4) metrics.multi4 = pct(m.multi4, sub.multi4);
      if (typeof m.tool_calls_mean === 'number' && Number.isFinite(m.tool_calls_mean)) metrics.toolCallsMean = m.tool_calls_mean;
      if (typeof m.hack_runs === 'number' && Number.isFinite(m.hack_runs)) metrics.hackRuns = m.hack_runs;
      rows.push({
        model: m.name.trim(),
        score: pct(m.pass, total),
        ...(m.effort ? { setting: m.effort } : {}),
        ...(m.access === 'open' ? { open: true } : m.access === 'proprietary' ? { open: false } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`SiliconBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
