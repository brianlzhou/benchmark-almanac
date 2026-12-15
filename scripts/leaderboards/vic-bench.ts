// ViC-Bench (arXiv:2505.14404, Tables II to V): Visual-in-Chain reasoning benchmark across Maze
// Navigation, Jigsaw Puzzle, Embodied Long-Horizon Planning, and Complex Counting over three
// evaluation stages, reporting unweighted mean accuracy (%) across all four tasks per stage.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.14404';
const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(raw: string): string {
  const s = raw.replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '').replace(/\s+/g, ' ').trim();
  if (/^Gemini-2\.0-flash$/i.test(s)) return 'Gemini-2.0-flash (snapshot unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'vic-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.14404',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Stage-3 full visual-in-chain accuracy (%) across Maze Navigation, Jigsaw Puzzle, Embodied Planning, and Complex Counting (Tables II to V), with Stage-1 and Stage-2 means in stats.',
  parts: {
    maze: 'Maze Navigation',
    jigsaw: 'Jigsaw Puzzle',
    embodied: 'Embodied Planning',
    counting: 'Complex Counting',
  },
  stats: {
    stage1Mean: { name: 'Stage-1 mean accuracy', unit: '%', better: 'higher' },
    stage2Mean: { name: 'Stage-2 mean accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-4o-20240513': 'gpt-4o-may-2024',
    'Gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'Claude-3.5-Sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'Step-1o-vision-32k': 'step-1o-vision',
    'LLaVA-OneVision-72B': 'llava-onevision-72b',
    'InternVL-2.5-78B': 'internvl2-5-78b',
    'InternVL-3-78B': 'internvl3-78b',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'SkyWork-R1V1-38B': 'skywork-r1v-38b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html)
      .map(grid)
      .filter((t) => t.length >= 20 && t[0]?.[0] === 'Method' && /Stage-1/i.test(t[0]?.[3] ?? '') && /Stage-3/i.test(t[0]?.join(' ') ?? ''));
    if (tables.length < 4) throw new Error(`Expected 4 ViC-Bench task tables, got ${tables.length}`);

    // Tables II, III, IV have Stage-1 ACC at col 3, Stage-2 ACC at col 4, Stage-3 ACC at col 7.
    // Table V (Complex Counting, 9 cols) has Stage-1 ACC at col 3, Stage-2 ACC at col 4, Stage-3 ACC at col 6.
    const taskDefs: ['maze' | 'jigsaw' | 'embodied' | 'counting', string[][], [number, number, number]][] = [
      ['maze', tables[0], [3, 4, 7]],
      ['jigsaw', tables[1], [3, 4, 7]],
      ['embodied', tables[2], [3, 4, 7]],
      ['counting', tables[3], [3, 4, 6]],
    ];

    type StageMap = Record<'Stage-1' | 'Stage-2' | 'Stage-3', Partial<Record<'maze' | 'jigsaw' | 'embodied' | 'counting', number>>>;
    const byModel = new Map<string, StageMap>();

    for (const [taskKey, tbl, [c1, c2, c3]] of taskDefs) {
      for (const r of tbl.slice(2)) {
        if (r[0] === r[1]) continue;
        const model = cleanModel(r[0] ?? '');
        if (!model) continue;
        const s1 = num(r[c1]);
        const s2 = num(r[c2]);
        const s3 = num(r[c3]);
        if (s1 === undefined || s2 === undefined || s3 === undefined) continue;
        const rec = byModel.get(model) ?? { 'Stage-1': {}, 'Stage-2': {}, 'Stage-3': {} };
        rec['Stage-1'][taskKey] = s1;
        rec['Stage-2'][taskKey] = s2;
        rec['Stage-3'][taskKey] = s3;
        byModel.set(model, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const s1 = rec['Stage-1'];
      const s2 = rec['Stage-2'];
      const s3 = rec['Stage-3'];
      if (s3.maze === undefined || s3.jigsaw === undefined || s3.embodied === undefined || s3.counting === undefined) continue;
      const metrics: Record<string, number> = {
        maze: s3.maze,
        jigsaw: s3.jigsaw,
        embodied: s3.embodied,
        counting: s3.counting,
      };
      if (s1.maze !== undefined && s1.jigsaw !== undefined && s1.embodied !== undefined && s1.counting !== undefined) {
        metrics.stage1Mean = r2((s1.maze + s1.jigsaw + s1.embodied + s1.counting) / 4);
      }
      if (s2.maze !== undefined && s2.jigsaw !== undefined && s2.embodied !== undefined && s2.counting !== undefined) {
        metrics.stage2Mean = r2((s2.maze + s2.jigsaw + s2.embodied + s2.counting) / 4);
      }
      rows.push({
        model,
        score: r2((s3.maze + s3.jigsaw + s3.embodied + s3.counting) / 4),
        metrics,
      });
    }
    return checked(rows, 18);
  },
};

export default board;
