// LexEval evaluates Chinese legal reasoning across 23 tasks spanning six cognitive levels.
// Tables 2 and 3 of arXiv:2409.20288 report zero-shot Average scores (%) and all six cognitive-level task groups for 15 LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2409.20288';
const round2 = (v: number) => Math.round(v * 100) / 100;

const meanOf = (vals: number[]) => {
  const valid = vals.filter(Number.isFinite);
  return valid.length ? round2(valid.reduce((a, b) => a + b, 0) / valid.length) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'lexeval',
  static: 'paper',
  url: 'https://github.com/CSHaitao/LexEval',
  feed,
  terms: 'The authors publish Tables 2 and 3 on arXiv. https://arxiv.org/abs/2409.20288',
  aliases: {
    'GPT-4': 'gpt-4-jun-2023',
    ChatGPT: 'gpt-3-5-turbo-jan-2024',
    'Qwen-14B-Chat': 'qwen-14b',
    'Qwen-7B-Chat': 'qwen-7b',
    'InternLM-7B-Chat': 'internlm-7b',
    'Baichuan-13B-Chat': 'baichuan-1-13b',
    ChatGLM3: 'chatglm3-6b',
    ChatGLM2: 'chatglm2-6b',
  },
  parts: {
    memorization: { name: 'Memorization', group: 'Cognitive level' },
    understanding: { name: 'Understanding', group: 'Cognitive level' },
    logicInference: { name: 'Logic Inference', group: 'Cognitive level' },
    discrimination: { name: 'Discrimination', group: 'Cognitive level' },
    generation: { name: 'Generation', group: 'Cognitive level' },
    ethics: { name: 'Ethics', group: 'Cognitive level' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    // Table 2 (zero-shot, ~17 rows) covers levels 1-3; Table 3 (~17 rows) covers levels 4-6 + Average.
    const t2 = tables.find((t) =>
      t[0]?.some((c) => /Memorization/i.test(c)) &&
      t[0]?.some((c) => /Logic Inference/i.test(c)) &&
      t.length >= 15 &&
      t.length <= 20,
    );
    const t3 = tables.find((t) =>
      t[0]?.some((c) => /Discrimination/i.test(c)) &&
      t[0]?.some((c) => /Ethic/i.test(c)) &&
      t[0]?.includes('Average') &&
      t.length >= 15 &&
      t.length <= 20,
    );
    if (!t2 || !t3) throw new Error('Missing LexEval Tables 2 and 3');

    const lvl13 = new Map<string, { memorization: number; understanding: number; logicInference: number }>();
    for (const cells of t2.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 15) continue;
      lvl13.set(model.toLowerCase(), {
        memorization: meanOf([1, 2, 3].map((i) => numberCell(cells[i] ?? ''))),
        understanding: meanOf([4, 5, 6, 7, 8].map((i) => numberCell(cells[i] ?? ''))),
        logicInference: meanOf([9, 10, 11, 12, 13, 14].map((i) => numberCell(cells[i] ?? ''))),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const cells of t3.slice(2)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || cells.length < 11) continue;
      const avg = numberCell(cells[10] ?? '');
      if (!Number.isFinite(avg)) continue;
      const metrics: Record<string, number> = {};
      const first = lvl13.get(model.toLowerCase());
      if (first) {
        if (Number.isFinite(first.memorization)) metrics.memorization = first.memorization;
        if (Number.isFinite(first.understanding)) metrics.understanding = first.understanding;
        if (Number.isFinite(first.logicInference)) metrics.logicInference = first.logicInference;
      }
      const disc = meanOf([1, 2].map((i) => numberCell(cells[i] ?? '')));
      const gen = meanOf([3, 4, 5, 6].map((i) => numberCell(cells[i] ?? '')));
      const eth = meanOf([7, 8, 9].map((i) => numberCell(cells[i] ?? '')));
      if (Number.isFinite(disc)) metrics.discrimination = disc;
      if (Number.isFinite(gen)) metrics.generation = gen;
      if (Number.isFinite(eth)) metrics.ethics = eth;
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 15);
  },
};

export default board;
