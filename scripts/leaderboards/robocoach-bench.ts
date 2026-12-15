// RoboCoach-Bench evaluates autonomous agents writing, training, diagnosing and revising robot policies across 32 tasks on ManiSkill, RoboTwin, Robomimic and MetaWorld.
// Extended Data Table 3 reports benchmark-wide mean task success rate across all 32 tasks (0 to 1, scaled by 100 to %) for 7 models under both Non-agentic and RoboCoach agentic harnesses (14 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2601.21570';
const r1 = (v: number) => Math.round(v * 1000) / 10;

const board: Leaderboard = {
  benchmark: 'robocoach-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2601.21570',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2601.21570 with robots.txt allowing HTML access.',
  aliases: {
    'Gemini 3.0 Pro': 'gemini-3-pro',
    'DeepSeek V3.2-Thinking': 'deepseek-v3-2',
  },
  stats: {
    upliftPp: { name: 'Agentic uplift over single-shot', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Base model' && g[0]?.[1] === 'Non-agentic mean' && g[0]?.[2] === 'RoboCoach mean');
    if (!t) throw new Error('RoboCoach-Bench Extended Data Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      if (!model || /^Mean$/i.test(model)) continue;
      const nonAgentic = num(r[1]);
      const agentic = num(r[2]);
      const uplift = num(r[3]);
      if (nonAgentic !== undefined) {
        rows.push({
          model,
          setting: 'Non-agentic (single-shot)',
          score: r1(nonAgentic),
        });
      }
      if (agentic !== undefined) {
        rows.push({
          model,
          harness: 'RoboCoach',
          score: r1(agentic),
          ...(uplift !== undefined ? { metrics: { upliftPp: uplift } } : {}),
        });
      }
    }
    return checked(rows, 14);
  },
};

export default board;
