// OpenAI Word Scrambling tests exact English word recovery across five character-level transformations: Cycled Letters, Anagrams 1, Anagrams 2, Symbol Insertion, and Reversed Words.
// Appendix Table H of the benchmark-introducing GPT-3 paper publishes accuracy (%) on all five tasks for eight GPT-3 model sizes under zero-shot, one-shot, and few-shot prompting.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2005.14165';

const TASKS = [
  'Cycled Letters',
  'Anagrams 1',
  'Anagrams 2',
  'Symbol Insertion',
  'Reversed Words',
] as const;

const SIZES = [
  ['Small', 'GPT-3 Small (125M)'],
  ['Med', 'GPT-3 Medium (350M)'],
  ['Large', 'GPT-3 Large (760M)'],
  ['XL', 'GPT-3 XL (1.3B)'],
  ['2.7B', 'GPT-3 2.7B'],
  ['6.7B', 'GPT-3 6.7B'],
  ['13B', 'GPT-3 13B'],
  ['175B', 'GPT-3 175B'],
] as const;

const SETTINGS = [
  { label: 'Zero-shot', offset: 5 },
  { label: 'One-shot', offset: 13 },
  { label: 'Few-shot', offset: 21 },
] as const;

const board: Leaderboard = {
  benchmark: 'word-scrambling-openai',
  static: 'paper',
  url: 'https://arxiv.org/abs/2005.14165',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2005.14165 with robots.txt allowing HTML access.',
  aliases: {
    'GPT-3 Medium (350M)': 'gpt-3-medium',
    'GPT-3 XL (1.3B)': 'gpt-3-xl-babbage',
    'GPT-3 175B': 'gpt-3-175b-davinci',
  },
  headline: 'Mean exact word-recovery accuracy (%) across all 5 word-scrambling tasks in GPT-3 Appendix Table H',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl.length >= 60 && tbl.some(r => r[0] === 'Cycled Letters') && tbl.some(r => r[0] === 'Reversed Words'),
    );
    if (!t) throw new Error('GPT-3 Appendix Table H not found');

    // Table 2.1 reports GPT-3 sizes in millions or billions. Preserve the Appendix H model names.
    const sizes = tables.find((g) => g[0]?.[0] === 'Model Name' && g[0]?.[6] === 'Batch Size');
    const paramsByName = new Map<string, number>();
    for (const [name, size] of sizes?.slice(1) ?? []) {
      const v = /^(\d+(?:\.\d+)?)(M|B)$/.exec(size);
      if (v) paramsByName.set(name.split(' or ')[0], Number(v[1]) / (v[2] === 'M' ? 1000 : 1));
    }

    const taskRows = new Map<string, string[]>();
    for (const r of t) {
      if ((TASKS as readonly string[]).includes(r[0])) taskRows.set(r[0], r);
    }
    if (taskRows.size !== TASKS.length) {
      throw new Error(`Expected ${TASKS.length} word-scrambling task rows, got ${taskRows.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const { label: setting, offset } of SETTINGS) {
      for (let s = 0; s < SIZES.length; s++) {
        const [, model] = SIZES[s];
        const col = offset + s;
        const vals: number[] = [];
        const metrics: Record<string, number> = {};
        for (const task of TASKS) {
          const v = num(taskRows.get(task)![col]);
          if (v === undefined) throw new Error(`Missing score for ${model} ${setting} ${task}`);
          vals.push(v);
          metrics[task] = v;
        }
        const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        const params = paramsByName.get(model.replace(/ \([^)]+\)$/, ''));
        if (params === undefined) throw new Error('GPT-3 Table 2.1 size missing for ' + model);
        rows.push({ model, setting, score: mean, metrics, params });
      }
    }
    return checked(rows);
  },
};

export default board;
