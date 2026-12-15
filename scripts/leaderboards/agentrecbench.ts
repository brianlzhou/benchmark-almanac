// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// AgentRecBench evaluates LLM agent recommendation across Amazon, Goodreads and Yelp using average HR@N (N=1,3,5).
// Table 2 reports classic recommendation hit rates for eight agent methods backed by Qwen-72B-Instruct, DeepSeek-V3 and GPT-4o-mini.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.19623';
const r2 = (v: number) => Math.round(v * 100) / 100;

const BACKBONES = ['Qwen-72B-Instruct', 'DeepSeek-V3', 'GPT-4o-mini'] as const;

const board: Leaderboard = {
  benchmark: 'agentrecbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.19623',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.19623 with robots.txt allowing HTML access.',
  harnesses: 'system',
  headline: 'The paper reports no overall score across datasets, so this is the plain mean of Amazon, Goodreads and Yelp classic recommendation hit rates (average HR@1, HR@3 and HR@5) from Table 2.',
  parts: {
    amazon: { name: 'Amazon', unit: '%', better: 'higher' },
    goodreads: { name: 'Goodreads', unit: '%', better: 'higher' },
    yelp: { name: 'Yelp', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[2] === 'Amazon' && g[3]?.[2] === 'Qwen' && g[3]?.[3] === 'Deepseek' && g[3]?.[4] === 'GPT');
    if (!t) throw new Error('AgentRecBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(4)) {
      const harness = (r[1] ?? '').trim();
      if (!harness) continue;
      for (let bi = 0; bi < BACKBONES.length; bi++) {
        const amazon = num(r[2 + bi]);
        const goodreads = num(r[5 + bi]);
        const yelp = num(r[8 + bi]);
        if (amazon === undefined || goodreads === undefined || yelp === undefined) continue;
        rows.push({
          model: BACKBONES[bi],
          harness,
          setting: 'Classic recommendation',
          score: r2((amazon + goodreads + yelp) / 3),
          metrics: { amazon, goodreads, yelp },
        });
      }
    }
    return checked(rows, 24);
  },
};

export default board;
