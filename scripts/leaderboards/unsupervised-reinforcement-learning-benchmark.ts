// Unsupervised Reinforcement Learning Benchmark (URLB, arXiv:2110.15191, Tables 4 and 5): mean fine-tuning
// return after 100k steps across 12 continuous-control tasks (Walker, Quadruped, Jaco) for nine unsupervised
// RL algorithms under states-based and pixels-based pre-training budgets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2110.15191';
const r1 = (v: number) => Math.round(v * 10) / 10;
const leadNum = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);

function parseUrlbTable(tbl: string[][], modality: 'States' | 'Pixels'): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  let i = 0;
  while (i < tbl.length) {
    const hdr = tbl[i]?.[0] ?? '';
    const m = hdr.match(/Pre-train\w*\s+for\s+([\d\\times\s^{}]+)\s*frames/i);
    if (!m) { i++; continue; }
    const budgetRaw = m[1];
    const budget = /2.*10\^?\{?6\}?/.test(budgetRaw)
      ? '2M pretrain'
      : /1.*10\^?\{?6\}?/.test(budgetRaw)
        ? '1M pretrain'
        : /5.*10\^?\{?5\}?/.test(budgetRaw)
          ? '500k pretrain'
          : '100k pretrain';
    const colHeader = tbl[i + 1] ?? [];
    const algos = colHeader.slice(2).map((a) => a.replace(/\s*\(DrQ-v2\)\s*/i, '').trim());
    const dataRows = tbl.slice(i + 2, i + 14);
    if (algos.length >= 9 && dataRows.length === 12) {
      algos.forEach((algo, idx) => {
        if (!algo) return;
        const walker: number[] = [];
        const quad: number[] = [];
        const jaco: number[] = [];
        for (const dr of dataRows) {
          const dom = (dr[0] ?? '').trim().toLowerCase();
          const v = leadNum(dr[idx + 2]);
          if (v === undefined) continue;
          if (dom === 'walker') walker.push(v);
          else if (dom === 'quadruped') quad.push(v);
          else if (dom === 'jaco') jaco.push(v);
        }
        const all = [...walker, ...quad, ...jaco];
        if (all.length === 12) {
          rows.push({
            model: algo,
            setting: `${modality} (${budget})`,
            score: r1(all.reduce((a, b) => a + b, 0) / 12),
            metrics: {
              walker: r1(walker.reduce((a, b) => a + b, 0) / walker.length),
              quadruped: r1(quad.reduce((a, b) => a + b, 0) / quad.length),
              jaco: r1(jaco.reduce((a, b) => a + b, 0) / jaco.length),
            },
          });
        }
      });
    }
    i += 14;
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'unsupervised-reinforcement-learning-benchmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2110.15191',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean adaptation return across 12 continuous-control tasks (Walker, Quadruped, Jaco) across states and pixels pre-training budgets from Tables 4 and 5.',
  parts: {
    walker: 'Walker (4 tasks)',
    quadruped: 'Quadruped (4 tasks)',
    jaco: 'Jaco (4 tasks)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html)
      .map(grid)
      .filter((t) => t.length >= 50 && t[0]?.length === 11 && /Pre-train/i.test(t[0]?.[0] ?? '') && /Domain/i.test(t[1]?.[0] ?? ''));
    if (tables.length < 2) throw new Error(`Expected 2 URLB tables, got ${tables.length}`);
    const rows = [...parseUrlbTable(tables[0], 'States'), ...parseUrlbTable(tables[1], 'Pixels')];
    return checked(rows, 50);
  },
};

export default board;
