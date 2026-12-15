// ZenML Bench evaluates coding agents on 18 real ZenML ML pipeline authoring, repair, and investigation tasks.
// Reads the live auto-generated bare-condition results table in the zenml-io/zenml-bench README, keeping only models
// evaluated across all tasks in the suite and computing their unweighted mean per-task pass rate (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/zenml-io/zenml-bench/main/README.md';

const board: Leaderboard = {
  benchmark: 'zenml-bench',
  url: 'https://github.com/zenml-io/zenml-bench',
  feed: FEED,
  terms: 'ZenML publishes ZenML Bench and baseline results in the public GitHub repository zenml-io/zenml-bench.',
  aliases: {
    'opus-5': 'claude-opus-5',
    'gpt-5.6-terra': 'gpt-5-6-terra',
    'haiku-4.5': 'claude-haiku-4-5',
    'gpt-5.4-mini': 'gpt-5-4-mini',
  },
  async fetch() {
    const md = await fetchText(FEED);
    const block = md.split('<!-- results:start -->')[1]?.split('<!-- results:end -->')[0];
    if (!block) throw new Error('ZenML Bench results block missing');
    const tbl = markdownTables(block)[0];
    if (!tbl || tbl[0]?.[0] !== 'task' || tbl.length < 19) {
      throw new Error('ZenML Bench results table unexpected');
    }
    const headers = tbl[0];
    const dataRows = tbl.slice(1);
    const rows: LeaderboardRow[] = [];
    for (let ci = 0; ci < headers.length; ci++) {
      const col = headers[ci];
      if (['task', 'tier', 'median cost', 'band'].includes(col)) continue;
      let sum = 0;
      let count = 0;
      let totalTrials = 0;
      for (const r of dataRows) {
        const cell = (r[ci] ?? '').trim();
        const m = cell.match(/^(\d+)\/(\d+)$/);
        if (!m) continue;
        const passed = Number(m[1]);
        const attempted = Number(m[2]);
        if (attempted <= 0) continue;
        sum += (passed / attempted) * 100;
        count += 1;
        totalTrials += attempted;
      }
      // Require full-suite coverage so partial-subset runs do not distort the whole-benchmark score
      if (count !== dataRows.length) continue;
      rows.push({
        model: col,
        score: Math.round((sum / count) * 100) / 100,
        setting: 'bare condition (no skill, no MCP)',
        trials: Math.round(totalTrials / count),
      });
    }
    return checked(rows, 2);
  },
};

export default board;
