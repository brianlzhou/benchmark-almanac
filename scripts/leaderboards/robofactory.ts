// RoboFactory (arXiv:2503.16408, CUHK-Shenzhen and Shanghai AI Laboratory, ICCV 2025):
// 11 embodied multi-agent robotic manipulation tasks spanning 1 to 4 arms.
// Table 2 reports Diffusion Policy success rates at 50, 100 and 150 demonstrations across all 11 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2503.16408';
const r2 = (v: number) => Math.round(v * 100) / 100;

function pct(raw: string): number {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)%$/);
  if (!m) throw new Error(`RoboFactory unexpected percentage: ${raw}`);
  return Number(m[1]);
}

const GROUPS = [
  { label: '1-Agent', key: 'oneAgent', tasks: ['Pick Meat', 'Stack Cube', 'Strike Cube'] },
  { label: '2-Agent', key: 'twoAgent', tasks: ['Pass Shoe', 'Place Food', 'Lift Barrier', 'Two Robots Stack Cube'] },
  { label: '3-Agent', key: 'threeAgent', tasks: ['Camera Alignment', 'Three Robots Stack Cube'] },
  { label: '4-Agent', key: 'fourAgent', tasks: ['Take Photo', 'Long Pipeline Delivery'] },
] as const;

const board: Leaderboard = {
  benchmark: 'robofactory',
  url: `${FEED}#S4.T2`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain mean success rate (%) across all 11 tasks in Table 2 (three 1-agent, four 2-agent, two 3-agent and two 4-agent tasks).',
  parts: {
    oneAgent: { name: '1-Agent (3 tasks)', unit: '%', better: 'higher', group: 'Agents' },
    twoAgent: { name: '2-Agent (4 tasks)', unit: '%', better: 'higher', group: 'Agents' },
    threeAgent: { name: '3-Agent (2 tasks)', unit: '%', better: 'higher', group: 'Agents' },
    fourAgent: { name: '4-Agent (2 tasks)', unit: '%', better: 'higher', group: 'Agents' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const parts = html.split('id="S4.T2"');
    if (parts.length !== 2) throw new Error('RoboFactory Table 2 not found');
    const ts = paperTables(parts[1].split('</figure>')[0]);
    if (!ts.length) throw new Error('RoboFactory Table 2 parse failed');
    const g = grid(ts[0]);
    if (g.length !== 17 || g[1].slice(2).join('|') !== '50 Demo|100 Demo|150 Demo') {
      throw new Error(`RoboFactory Table 2 shape changed: rows=${g.length}, hdr=${g[1]?.join('|')}`);
    }

    const byTask = new Map<string, [number, number, number]>();
    const byAvg = new Map<string, [number, number, number]>();
    let curGroup = '';
    for (const r of g.slice(2)) {
      if (r[0].trim()) curGroup = r[0].trim();
      const name = r[1].trim();
      const triple: [number, number, number] = [pct(r[2]), pct(r[3]), pct(r[4])];
      if (name === 'Average') byAvg.set(curGroup, triple);
      else byTask.set(name, triple);
    }

    const budgets = ['50 demonstrations', '100 demonstrations', '150 demonstrations'];
    const rows: LeaderboardRow[] = budgets.map((setting, bi) => {
      const metrics: Record<string, number> = {};
      let sumAll = 0;
      let countAll = 0;
      for (const grp of GROUPS) {
        let s = 0;
        for (const t of grp.tasks) {
          const v = byTask.get(t)?.[bi];
          if (v === undefined) throw new Error(`RoboFactory missing task ${t}`);
          s += v;
          sumAll += v;
          countAll++;
        }
        const avg = byAvg.get(grp.label)?.[bi];
        if (avg === undefined) throw new Error(`RoboFactory missing average for ${grp.label}`);
        if (Math.abs(avg - s / grp.tasks.length) > 0.05) {
          throw new Error(`RoboFactory group average mismatch for ${grp.label} (${setting}): ${avg} vs ${s / grp.tasks.length}`);
        }
        metrics[grp.key] = avg;
      }
      if (countAll !== 11) throw new Error(`RoboFactory expected 11 tasks, got ${countAll}`);
      return {
        model: 'Diffusion Policy',
        setting,
        score: r2(sumAll / 11),
        metrics,
      };
    });
    return checked(rows, 3);
  },
};

export default board;
