import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2612.23479';
const workspaces = {
  cabinet: 'Cabinet Doors',
  ceiling: 'Ceiling Panel',
  underCarPin: 'Under-Car 1-Pin',
  glass: 'Glass Rack',
  multiBolt: 'Multi-Bolt',
  shield: 'Wide Shield',
  underCarArms: 'Under-Car 4-Arm',
};
const parts = Object.fromEntries(Object.entries(workspaces).flatMap(([key, name]) => [
  [key, { name, group: 'Safe Success' }],
  [key + 'Success', { name, group: 'Success Rate' }],
]));

export function gazeSafeRows(html: string): LeaderboardRow[] {
  const tables = publishedTables(html);
  function grid(anchor: string, digest: string, figureDigest: string) {
    const matches = tables.filter(t => t.anchor === anchor);
    const t = matches[0];
    if (matches.length !== 1 || t.digest !== digest || t.figureDigest !== figureDigest) {
      throw new Error('GazeSafe paper changed at ' + anchor);
    }
    return t.rows;
  }
  const task = grid('S3.T2', '7e382be7607bf89151b7', '7d314c3d754f28b441bd');
  const safe = grid('S3.T3', 'ab979a5c7cd0f08a914e', '57e3dd6048e1b2363da1');

  // Each policy label is on the second line of its pair. Exclude family headings and cross-policy averages.
  const rows: LeaderboardRow[] = [];
  for (const named of [3, 5, 7, 9, 11, 13, 16, 18, 20, 23, 25]) {
    const label = safe[named][0];
    if (!label || label !== task[named][0] || safe[named - 1][0] || task[named - 1][0]) {
      throw new Error('Mismatched GazeSafe policy pair');
    }
    const lora = label === 'π 0.5 LoRA';
    const model = lora ? 'π0.5' : label === 'π RL' ? 'π-RL' : label;
    for (const i of [named - 1, named]) {
      const gaze = i === named;
      const s = safe[i], t = task[i];
      if (s[1] !== (gaze ? '✓' : '✗') || t[1] !== s[1]) throw new Error('Mismatched gaze condition');
      const setting = (lora ? 'LoRA · ' : '') + (gaze ? 'With Gaze' : 'No Gaze');
      const metrics: Record<string, number> = { success: numberCell(t[9]) };
      for (const [j, key] of Object.keys(workspaces).entries()) {
        metrics[key] = numberCell(s[j + 2]);
        metrics[key + 'Success'] = numberCell(t[j + 2]);
      }
      // The authors compute gains before rounding. Retain the printed values.
      if (gaze) {
        metrics.safeGain = numberCell(s[10].replace(/^\+\s*/, ''));
        metrics.successGain = numberCell(t[10].replace(/^\+\s*/, ''));
      }
      rows.push({ model, setting, score: numberCell(s[9]), metrics });
    }
  }
  return rows;
}

export default {
  benchmark: 'gazesafe',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.23479',
  feed,
  terms: 'GazeSafe, arXiv 2612.23479, Tables II and III. The authors publish both results for each policy and gaze condition.',
  headline: 'Table III reports average Safe Success across seven workspaces with 100 trials each. Table II reports task completion on the same trials.',
  parts,
  stats: {
    success: { name: 'Success Rate', unit: '%', better: 'higher', note: 'Task completion regardless of safety violations.' },
    safeGain: { name: 'Safe Success gain with gaze (percentage points)', unit: 'score', better: 'higher' },
    successGain: { name: 'Success Rate gain with gaze (percentage points)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return gazeSafeRows(await paperHtml(feed));
  },
} satisfies Leaderboard;
