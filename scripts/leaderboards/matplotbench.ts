// MatPlotBench evaluates scientific data visualization code generation from natural language instructions and raw datasets.
// Reads the main evaluation results table from the official thunlp/MatPlotAgent GitHub README (ACL 2024 Findings).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/thunlp/MatPlotAgent/main/README.md';

const firstNum = (cell: string) => {
  const m = cell.replace(/\*\*/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'matplotbench',
  url: 'https://github.com/thunlp/MatPlotAgent',
  feed,
  terms: 'The authors publish the main evaluation table in the public thunlp/MatPlotAgent GitHub repository.',
  aliases: {
    'GPT-4': 'gpt-4-jun-2023',
    'GPT-3.5': 'gpt-3-5-turbo-jan-2024',
    'Deepseek-coder-6.7B-instruct': 'deepseek-coder-6-7b',
    'Deepseek-coder-33B-instruct': 'deepseek-coder-33b',
    'CodeLlama-34B-Instruct': 'codellama-34b-instruct',
  },
  stats: {
    zeroShotCot: { name: 'Zero-shot CoT', unit: 'score', better: 'higher', note: 'Score out of 100 using zero-shot chain-of-thought prompting.' },
    matPlotAgent: { name: 'MatPlotAgent (GPT-4V)', unit: 'score', better: 'higher', note: 'Score out of 100 using the MatPlotAgent workflow with GPT-4V visual feedback.' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const lines = md.split(/\r?\n/);
    const headerIdx = lines.findIndex((l) => /Direct.*Decod/i.test(l) && /Zero-Shot/i.test(l) && /GPT-4V/i.test(l));
    if (headerIdx < 0) throw new Error('Missing MatPlotBench results table in README');

    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(headerIdx + 2)) {
      if (!line.trim().startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 4) continue;
      const model = cells[0]
        .replace(/\(\s*\[[^\]]*\]\([^)]*\)\s*\)/g, '')
        .replace(/\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\*\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!model) continue;
      const direct = firstNum(cells[1]);
      if (!Number.isFinite(direct)) continue;
      const cot = firstNum(cells[2]);
      const agent = firstNum(cells[3]);
      const metrics: Record<string, number> = {};
      if (Number.isFinite(cot)) metrics.zeroShotCot = cot;
      if (Number.isFinite(agent)) metrics.matPlotAgent = agent;
      rows.push({ model, score: direct, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
