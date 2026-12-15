// The source reports no overall score across tasks. The headline is the plain mean of the 6 task columns, computed by this importer.
// RePin evaluates interaction-grounded object memory in egocentric video across instance identification (ID), place tracking (PT) and direction estimation (DE).
// Table 3 reports all 6 task-reference percentages under no-frame, uniform-frame and key-frame inputs for 9 multimodal models (27 rows), joined with Table 7 exact model identifiers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.01173';
const r2 = (v: number) => Math.round(v * 100) / 100;

const TASKS: [string, string, number][] = [
  ['eToI', 'Event to Instance (E->I)', 1],
  ['eToP', 'Event to Place (E->P)', 4],
  ['iToP', 'Instance to Place (I->P)', 7],
  ['eToD', 'Event to Direction (E->D)', 10],
  ['iToD', 'Instance to Direction (I->D)', 13],
  ['pToD', 'Place to Direction (P->D)', 16],
];

const SETTINGS: [number, string][] = [
  [0, 'No frames'],
  [1, 'Uniform frames'],
  [2, 'Key frames'],
];

const board: Leaderboard = {
  benchmark: 'repin',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.01173',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2612.01173 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
  },
  headline: 'Table 3 reports percentages separately for all six RePin task-reference pairs without an overall average, so this is the plain mean across all six tasks under each frame-input setting.',
  parts: Object.fromEntries(TASKS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'none' && g[1]?.[2] === 'unif.' && g[1]?.[3] === 'key');
    if (!t) throw new Error('RePin Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').replace(/\[\s*\d+\s*\]/g, '').trim();
      if (!raw || r[0] === r[1]) continue;
      for (const [offset, setting] of SETTINGS) {
        const vals = TASKS.map(([, , base]) => num(r[base + offset]));
        if (!vals.every((v): v is number => v !== undefined)) continue;
        const metrics: Record<string, number> = {};
        TASKS.forEach(([k], i) => { metrics[k] = vals[i]; });
        rows.push({
          model: raw,
          setting,
          score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
          metrics,
        });
      }
    }
    return checked(rows, 27);
  },
};

export default board;
