// Workspace-Bench full 388-task split from Table 4 of arXiv:2605.03596 (separate from the 100-task
// Workspace-Bench-Lite leaderboard). Headline is Total rubric pass rate (%), with Easy, Medium, and Hard
// difficulty splits in parts and task pass rates at 30% to 100% thresholds in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2605.03596';
const HTML = 'https://arxiv.org/html/2605.03596';

const board: Leaderboard = {
  benchmark: 'workspacebench',
  static: 'paper',
  harnesses: 'system',
  url: PAPER,
  feed: `${HTML} (Table 4)`,
  terms: PAPER_TERMS,
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: {
    taskPassThreshold30: { name: 'Tasks passing at 30% threshold', unit: '%', better: 'higher' },
    taskPassThreshold50: { name: 'Tasks passing at 50% threshold', unit: '%', better: 'higher' },
    taskPassThreshold70: { name: 'Tasks passing at 70% threshold', unit: '%', better: 'higher' },
    taskPassThreshold90: { name: 'Tasks passing at 90% threshold', unit: '%', better: 'higher' },
    taskPassThreshold100: { name: 'Tasks passing at 100% threshold', unit: '%', better: 'higher' },
  },
  aliases: {
    'Kimi-2.5': 'kimi-k2-5',
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[0] === 'Agent Harness' && g[0]?.[1] === 'Backbone LLM' && g[0]?.[5] === 'Total',
    );
    if (!t) throw new Error('Workspace-Bench Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 11 || !r[0] || !r[1]) continue;
      rows.push({
        model: r[1].trim(),
        harness: r[0].trim(),
        score: numberCell(r[5]),
        metrics: {
          easy: numberCell(r[2]),
          medium: numberCell(r[3]),
          hard: numberCell(r[4]),
          taskPassThreshold30: numberCell(r[6]),
          taskPassThreshold50: numberCell(r[7]),
          taskPassThreshold70: numberCell(r[8]),
          taskPassThreshold90: numberCell(r[9]),
          taskPassThreshold100: numberCell(r[10]),
        },
      });
    }
    return checked(rows, 20);
  },
};
export default board;
