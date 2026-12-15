// DiagramGenBenchmark evaluates diagram generation from natural language to executable diagram code.
// Reads Table 2 (Main results for diagram generation, Code Agent) from the DiagramAgent arXiv HTML paper, using Pass@1 (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2411.11916';

const board: Leaderboard = {
  benchmark: 'diagramgenbenchmark',
  url: 'https://arxiv.org/abs/2411.11916',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  aliases: {
    'Code-Llama 34B': 'codellama-34b-instruct',
    'Llama-3.1 8B': 'llama-3-1-8b',
    'DeepSeek-Coder 33B': 'deepseek-coder-33b',
    'Qwen2.5-Coder 7B': 'qwen2-5-coder-7b',
    'Qwen2 7B': 'qwen2-7b',
    'GLM-4-plus': 'glm-4-plus',
  },
  stats: {
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    codeBleu: { name: 'CodeBLEU', unit: '%', better: 'higher' },
    editDist: { name: 'Edit distance', unit: '%', better: 'lower' },
    chrf: { name: 'chrF', unit: '%', better: 'higher' },
    ruby: { name: 'RUBY', unit: '%', better: 'higher' },
    clipFid: { name: 'CLIP-FID', unit: 'score', better: 'lower' },
    lpips: { name: 'LPIPS', unit: '%', better: 'lower' },
    psnr: { name: 'PSNR', unit: 'score', better: 'higher' },
    msSsim: { name: 'MS-SSIM', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Pass@1/i.test(c)) && t[0]?.some((c) => /CLIP-FID/i.test(c)) && t.some((r) => /Qwen2\.5-Coder/i.test(r[0] ?? '')));
    if (!table) throw new Error('DiagramGenBenchmark Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const base = (r[0] ?? '').replace(/\s*\[\s*\d+\s*\]\s*,?/g, '').trim();
      const size = (r[1] ?? '').trim();
      const score = num(r[2]);
      if (!base || score === undefined) continue;
      const model = size && size !== '-' ? `${base} ${size}` : base;
      const metrics: Record<string, number> = {};
      const mKeys = ['rougeL', 'codeBleu', 'editDist', 'chrf', 'ruby', 'clipFid', 'lpips', 'psnr', 'msSsim'];
      mKeys.forEach((k, i) => {
        const v = num(r[i + 3]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 15);
  },
};

export default board;
