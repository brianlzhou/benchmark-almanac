// FrenchBench evaluates French language understanding and generation across five multiple-choice tasks and five generative tasks.
// Tables 4 and 5 of the benchmark-introducing CroissantLLM paper publish per-task and average scores (0 to 1) across 12 models, with 10 models evaluated on all 10 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.00786';

const ALIAS: Record<string, string> = {
  'Llama2(7B)': 'Llama 2 7B',
  'Mistral(7B)': 'Mistral 7B',
  'TinyLlama(1.1B)': 'TinyLlama 1.1B',
  'OPT(1.3B)': 'OPT 1.3B',
  'Pythia(1.4B)': 'Pythia 1.4B',
  'Bloom(1.1B)': 'BLOOM 1.1B',
  'Bloom(3B)': 'BLOOM 3B',
  'mGPT(1.3B)': 'mGPT 1.3B',
  'CroissantLLM (1.3B)': 'CroissantLLM 1.3B',
  'CroissantCool (1.3B)': 'CroissantCool 1.3B',
};

const board: Leaderboard = {
  benchmark: 'frenchbench-croissantllm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2402.00786',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2402.00786 with robots.txt allowing HTML access.',
  headline: 'Mean score across all 10 FrenchBench multiple-choice and generative tasks (Tables 4 and 5, 0 to 1 scale)',
  parts: {
    mc_avg: 'Multiple-choice average',
    gen_avg: 'Generative average',
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const mcTable = tables.find(tbl => tbl[0]?.includes('Hellaswag(fr)') && tbl[0]?.includes('Belebele(fr)'));
    const genTable = tables.find(tbl => tbl[0]?.includes('FGenQ') && tbl[0]?.includes('FTrivia'));
    if (!mcTable || !genTable) throw new Error('FrenchBench Tables 4 and 5 not found');

    const mcMap = new Map<string, { vals: number[]; avg: number }>();
    for (const r of mcTable.slice(1)) {
      const name = (r[0] ?? '').trim();
      const vals = r.slice(1, 6).map(num);
      const avg = num(r[6]);
      if (!name || vals.some(v => v === undefined) || avg === undefined) continue;
      mcMap.set(name, { vals: vals as number[], avg });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of genTable.slice(1)) {
      const name = (r[0] ?? '').trim();
      const mc = mcMap.get(name);
      if (!mc) continue;
      // Omit models missing any of the 5 generative tasks (such as FTrivia) to preserve full 10-task coverage.
      const genVals = r.slice(1, 6).map(num);
      const genAvg = num(r[6]);
      if (genVals.some(v => v === undefined) || genAvg === undefined) continue;
      const all = [...mc.vals, ...(genVals as number[])];
      const score = Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 1000) / 1000;
      rows.push({
        model: ALIAS[name] ?? name,
        score,
        metrics: { mc_avg: mc.avg, gen_avg: genAvg },
      });
    }
    return checked(rows);
  },
};

export default board;
