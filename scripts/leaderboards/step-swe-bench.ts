// Step-SWE-Bench: StepFun's six-harness coding agent evaluation table from the Step 3.7 Flash release post.
// The headline score is the published mean across all six coding agent harnesses.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://static.stepfun.com/blog/step-3.7-flash/';

const HARNESS_KEYS: Record<string, string> = {
  'Hermes Agent': 'hermesAgent',
  OpenClaw: 'openClaw',
  'Claude Code': 'claudeCode',
  KiloCode: 'kiloCode',
  OpenCode: 'openCode',
  RooCode: 'rooCode',
};

const board: Leaderboard = {
  benchmark: 'step-swe-bench',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (six-harness Step-SWE-Bench table)`,
  headline: 'Plain mean of the six coding agent harness pass rates reported in the Step 3.7 Flash launch post.',
  terms: 'Public StepFun release blog table. Benchmark Almanac credits StepFun and links the source.',
  parts: {
    hermesAgent: { name: 'Hermes Agent', group: 'Harness' },
    openClaw: { name: 'OpenClaw', group: 'Harness' },
    claudeCode: { name: 'Claude Code', group: 'Harness' },
    kiloCode: { name: 'KiloCode', group: 'Harness' },
    openCode: { name: 'OpenCode', group: 'Harness' },
    rooCode: { name: 'RooCode', group: 'Harness' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text === 'Hermes Agent') && tbl.some((r) => r[0]?.text === 'Claude Code'));
    if (!t) throw new Error('Step-SWE-Bench harness table missing');
    const models = t[0].slice(1).map((c) => c.text.trim());
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      if (!model) continue;
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const r of t.slice(1)) {
        const key = HARNESS_KEYS[r[0]?.text.trim() ?? ''];
        const v = num(r[i + 1]?.text);
        if (key && v !== undefined) {
          metrics[key] = v;
          vals.push(v);
        }
      }
      if (vals.length === 6) {
        const score = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        rows.push({ model, score, metrics });
      }
    }
    if (!rows.length) throw new Error('Step-SWE-Bench rows missing');
    return rows;
  },
};

export default board;
