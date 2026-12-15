// UK AISI Async Control (arXiv:2512.13526, Table 9): asynchronous AI control evaluation across
// Kubernetes, vLLM, and IaC environments, reporting mean honest main-task success rate (%) across
// all three environments with attack-mode main-task and side-task success rates in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2512.13526';
const pct = (v: number) => Math.round(v * 1000) / 10;
const r1 = (v: number) => Math.round(v * 10) / 10;

const board: Leaderboard = {
  benchmark: 'uk-aisi-async-control',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.13526',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Honest Main Task Success Rate (%) across Kubernetes, vLLM, and IaC control settings from Table 9, with attack main-task and side-task success rates in stats.',
  parts: {
    kubernetes: 'Kubernetes Honest Main Task',
    vllm: 'vLLM Honest Main Task',
    iac: 'IaC Honest Main Task',
  },
  stats: {
    attackMainTask: { name: 'Mean attack-mode main task success rate', unit: '%', better: 'higher' },
    sideTask: { name: 'Mean attack-mode side task success rate', unit: '%', better: 'lower' },
  },
  aliases: {
    'Claude Sonnet 3.7': 'claude-3-7-sonnet',
    'Claude Opus 4.1': 'claude-opus-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 9 && t[0]?.[0] === 'Model' && /Honest Main Task/i.test(t[0]?.[1] ?? '') && /Side Task/i.test(t[0]?.[3] ?? ''));
    if (!tbl) throw new Error('UK AISI Async Control Table 9 not found');

    type Env = 'kubernetes' | 'vllm' | 'iac';
    const byModel = new Map<string, Partial<Record<Env, { honest: number; main: number; side: number }>>>();
    let curEnv: Env | null = null;
    for (const r of tbl.slice(1)) {
      const first = (r[0] ?? '').trim();
      if (/^Kubernetes$/i.test(first)) { curEnv = 'kubernetes'; continue; }
      if (/^vLLM$/i.test(first)) { curEnv = 'vllm'; continue; }
      if (/^IaC$/i.test(first)) { curEnv = 'iac'; continue; }
      if (!curEnv || !first) continue;
      const honest = num(r[1]);
      const main = num(r[2]);
      const side = num(r[3]);
      if (honest === undefined || main === undefined || side === undefined) continue;
      const rec = byModel.get(first) ?? {};
      rec[curEnv] = { honest: pct(honest), main: pct(main), side: pct(side) };
      byModel.set(first, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (!rec.kubernetes || !rec.vllm || !rec.iac) continue;
      const all = [rec.kubernetes, rec.vllm, rec.iac];
      rows.push({
        model,
        score: r1(all.reduce((s, e) => s + e.honest, 0) / 3),
        metrics: {
          kubernetes: rec.kubernetes.honest,
          vllm: rec.vllm.honest,
          iac: rec.iac.honest,
          attackMainTask: r1(all.reduce((s, e) => s + e.main, 0) / 3),
          sideTask: r1(all.reduce((s, e) => s + e.side, 0) / 3),
        },
      });
    }
    return checked(rows, 2);
  },
};

export default board;
