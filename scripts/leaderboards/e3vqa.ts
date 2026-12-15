// E3VQA evaluates visual question answering across paired egocentric and exocentric views of the same scene.
// Reads Table 1 from the E3VQA arXiv HTML paper using flatPaperTables, taking Avg. accuracy (%) as headline with Ego/Exo task parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.21955';

const meanVal = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);

const board: Leaderboard = {
  benchmark: 'e3vqa',
  url: 'https://arxiv.org/abs/2505.21955',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: {
    poseEgo: 'Pose and Action (Ego)',
    poseExo: 'Pose and Action (Exo)',
    objEgo: 'Object and Attribute (Ego)',
    objExo: 'Object and Attribute (Exo)',
    numEgo: 'Numerical (Ego)',
    numExo: 'Numerical (Exo)',
    spaEgo: 'Spatial (Ego)',
    spaExo: 'Spatial (Exo)',
  },
  aliases: {
    'InternVL3-14B': 'internvl3-14b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'InternVL2-8B': 'internvl2-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find((t) => t[0]?.[0] === 'LVLMs' && t[1]?.includes('Avg.') && t.some((r) => /GPT-4o/.test(r[0] ?? '')));
    if (!table) throw new Error('E3VQA Table 1 missing');
    const keys = ['poseEgo', 'poseExo', 'objEgo', 'objExo', 'numEgo', 'numExo', 'spaEgo', 'spaExo'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (!r[0] || r[0] === r[1]) continue;
      const model = r[0].replace(/\s*\[\s*\d+\s*\]/g, '').trim();
      const score = meanVal(r[9]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = meanVal(r[i + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 14);
  },
};

export default board;
