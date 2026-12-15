// UI-I2E-Bench (ACL 2025): GUI grounding benchmark across Web, Desktop, and Mobile UI elements.
// Reads the live UI-I2E-Bench single-benchmark table (singleTableData) from colmon46.github.io/i2e-bench-leaderboard/leaderboard.js.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://colmon46.github.io/i2e-bench-leaderboard/';
const FEED = 'https://colmon46.github.io/i2e-bench-leaderboard/leaderboard.js';

const PART_KEYS = [
  ['web', 'Web', 'Platform'],
  ['desktop', 'Desktop', 'Platform'],
  ['mobile', 'Mobile', 'Platform'],
  ['button', 'Button', 'Element'],
  ['icon', 'Icon', 'Element'],
  ['dropdown', 'Dropdown', 'Element'],
  ['input', 'Input', 'Element'],
  ['toggle', 'Toggle', 'Element'],
  ['explicit', 'Explicit instruction', 'Instruction'],
  ['implicit', 'Implicit instruction', 'Instruction'],
] as const;

const board: Leaderboard = {
  benchmark: 'ui-i2e-bench',
  url: URL,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the UI-I2E-Bench authors.',
  parts: Object.fromEntries(PART_KEYS.map(([k, name, group]) => [k, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const block = js.match(/const\s+singleTableData\s*=\s*\[([\s\S]*?)\];/)?.[1];
    if (!block) throw new Error('UI-I2E-Bench singleTableData not found in leaderboard.js');
    const rows: LeaderboardRow[] = [];
    for (const m of block.matchAll(/\{\s*model:\s*"([^"]+)"\s*,\s*avg:\s*([\d.]+)\s*,\s*values:\s*\[([^\]]+)\]/g)) {
      const rawModel = m[1].trim();
      const score = Number(m[2]);
      const vals = m[3].split(',').map((s) => Number(s.trim()));
      if (!rawModel || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      PART_KEYS.forEach(([k], i) => {
        if (Number.isFinite(vals[i])) metrics[k] = vals[i];
      });
      rows.push({
        model: guardUndated(rawModel),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`UI-I2E-Bench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
