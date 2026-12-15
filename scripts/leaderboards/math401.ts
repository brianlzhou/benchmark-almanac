// MATH 401 evaluates LLM arithmetic computation across 401 expressions covering elementary, decimal, negative, irrational, and large-number operations.
// Reads Table 3 (full 37-model evaluation) from the arXiv HTML paper, reporting best-prompt accuracy (%) with relative error (RE) and non-numerical rate (NNR) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2304.02015';

const board: Leaderboard = {
  benchmark: 'math401',
  url: 'https://arxiv.org/abs/2304.02015',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Best-prompt accuracy (%) across 401 arithmetic expressions from Table 3, with Relative Error (RE) and Non-Numerical Rate (NNR) in stats.',
  parts: {
    logarithm: { name: 'Logarithms', unit: '%', better: 'higher', note: 'Table 1 covers the largest models. Table 5 gives the ChatGPT result for Cal*.' },
  },
  stats: {
    re: { name: 'Relative Error (RE)', unit: 'score', better: 'lower' },
    nnr: { name: 'Non-Numerical Rate (NNR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const groups = grids.find(t => t[0]?.[8] === '\\log' && t[0]?.[16] === 'All');
    const prompts = grids.find(t => t[0]?.[0] === 'Group' && t[0]?.[3] === 'Cal*' && t[0]?.[5] === 'Cal*4');
    if (!groups || !prompts) throw new Error('MATH 401 grouped results missing');
    // Table 1 labels the largest member of each family. Use the exact family/size
    // pair and require its reported integer overall to agree with Table 3.
    const names: Record<string, string> = {
      'GPT-4|?': 'gpt-4', 'InstructGPT|175B': 'text-davinci-003', 'CodeX|175B': 'code-davinci-002',
      'Galactica|120B': 'galactica-120b', 'LLaMA|65B': 'llama-65b', 'OPT|175B': 'opt-175b',
      'GPT-Neox|20B': 'gpt-neox-20b', 'GLM|130B': 'glm-130b', 'BloomZ|176B': 'bloomz-176b',
      'Bloom|176B': 'bloom-176b', 'T0++|11B': 'T0++-11b', 'Flan-T5|11B': 'flan-t5-xxl-11b',
    };
    const logRows = new Map(groups.slice(1).map(r => [names[r[0] + '|' + r[1]], r]));
    const tables = grids.filter(
      (t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Prompt' && t[0]?.some((c) => /Acc/i.test(c)),
    );
    const table = tables.sort((a, b) => b.length - a.length)[0];
    if (!table) throw new Error('MATH 401 Table 3 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const prompt = (r[1] ?? '').trim();
      const acc = num(r[2]);
      if (!model || acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const group = logRows.get(model);
      const isChat = model === 'gpt-3.5-turbo-0301' && prompt === 'Cal*';
      const logScore = isChat ? num(prompts.find(r => r[0] === '16 Log')?.[3] ?? '') :
        group && num(group[16]) === Math.round(acc) ? num(group[8]) : undefined;
      if (logScore !== undefined) metrics.logarithm = logScore;
      const re = num(r[3]); if (re !== undefined) metrics.re = re;
      const nnr = num(r[4]); if (nnr !== undefined) metrics.nnr = nnr;
      rows.push({
        model,
        ...(prompt && prompt !== '\\emptyset' ? { setting: `prompt ${prompt}` } : {}),
        score: acc,
        metrics,
      });
    }
    return checked(rows, 35);
  },
};

export default board;
