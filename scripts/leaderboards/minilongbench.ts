// MiniLongBench evaluates long-context LLMs across six compressed LongBench categories (SQA, MQA, SUM, FSL, SYN, CODE).
// Reads Table 2 from the MiniLongBench arXiv HTML paper, reporting the plain unweighted mean score across all six categories.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.19959';
const r4 = (v: number) => Math.round(v * 10000) / 10000;

const board: Leaderboard = {
  benchmark: 'minilongbench',
  url: 'https://arxiv.org/abs/2505.19959',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean score (0 to 1) across all six MiniLongBench categories (SQA, MQA, SUM, FSL, SYN, CODE) from Table 2.',
  parts: {
    sqa: 'Single-Doc QA (SQA)',
    mqa: 'Multi-Doc QA (MQA)',
    sum: 'Summarization (SUM)',
    fsl: 'Few-Shot Learning (FSL)',
    syn: 'Synthetic (SYN)',
    code: 'Code (CODE)',
  },
  aliases: {
    'ChatGLM4-9B': 'glm-4-9b',
    'Qwen2-7B': 'qwen2-7b-instruct',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen2.5-14B': 'qwen2-5-14b',
    'Qwen2.5-32B': 'qwen2-5-32b',
    'Llama2-7B': 'llama-2-7b',
    'Llama3-8B': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'SQA' && t[0]?.[6] === 'CODE' && t.some((r) => r[0] === 'DeepSeek-V3-128k' && r[1] === '0.43'),
    );
    if (!table) throw new Error('MiniLongBench Table 2 missing');
    const keys = ['sqa', 'mqa', 'sum', 'fsl', 'syn', 'code'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const ctxMatch = raw.match(/^(.*?)-(\d+k)$/i);
      const model = ctxMatch ? ctxMatch[1] : raw;
      const setting = ctxMatch ? `${ctxMatch[2]} context` : undefined;
      const vals = keys.map((_, i) => num(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = nums[i]; });
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r4(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 19);
  },
};

export default board;
