// Spatial457 (arXiv:2502.08636, Table 2): seven-task 6D spatial reasoning benchmark spanning five
// difficulty levels (single object through 6D spatial relationships), reporting unweighted mean accuracy (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.08636';
const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '').replace(/\s+/g, ' ').trim();
  if (/^GeminiPro 1\.5$/i.test(s)) return 'Gemini 1.5 Pro';
  return s;
}

const board: Leaderboard = {
  benchmark: 'spatial457',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.08636',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean accuracy (%) across all seven Spatial457 question types (Levels 1 to 5) from Table 2.',
  parts: {
    singleObject: 'L1 Single Object',
    multiObject: 'L2 Multi-Object',
    spatial2d: 'L3 2D Spatial',
    occlusion: 'L4 Occlusion',
    pose3d: 'L4 3D Pose',
    collisions: 'L5 Collisions',
    spatial6d: 'L5 6D Spatial',
  },
  aliases: {
    'Qwen2-VL-7B-Inst.': 'qwen2-vl-7b-instruct',
    'InternVL2-8B': 'internvl2-8b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 12 && t[0]?.length === 8 && /Difficulty Level/i.test(t[0]?.[0] ?? '') && /6D Spatial/i.test(t[1]?.[7] ?? ''));
    if (!tbl) throw new Error('Spatial457 Table 2 not found');
    const keys = ['singleObject', 'multiObject', 'spatial2d', 'occlusion', 'pose3d', 'collisions', 'spatial6d'];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = cleanModel(r[0] ?? '');
      if (!model || /^(?:Random|Human)$/i.test(model)) continue;
      const vals = keys.map((_, i) => num(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = nums[i]; });
      rows.push({
        model,
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 9);
  },
};

export default board;
