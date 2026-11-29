// DyVal: Graph-informed Dynamic Evaluation of Large Language Models (ICLR 2024).
// Reads the official DyVal leaderboard Markdown from llm-eval/llm-eval.github.io.
// Headline is the plain mean accuracy (%) across each model's scored reasoning tasks in the All results table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/llm-eval/llm-eval.github.io/master/docs/pages/leaderboard/dyval.md';

const board: Leaderboard = {
  benchmark: 'dyval',
  url: 'https://llm-eval.github.io/pages/leaderboard/dyval.html',
  feed: FEED,
  aliases: {
    'LLaMA2-13B Chat': 'llama-2-13b',
  },
  terms: 'The Microsoft Research Asia DyVal authors publish this leaderboard at https://llm-eval.github.io/.',
  headline: 'Mean accuracy (%) across scored dynamic graph-generated reasoning tasks (Arithmetic, Linear Equation, Boolean, Deductive, Abductive, Reachability, and Max Sum Path).',
  parts: {
    arithmetic: { name: 'Arithmetic', group: 'Task', unit: '%' },
    linearEquation: { name: 'Linear equation', group: 'Task', unit: '%' },
    booleanLogic: { name: 'Boolean logic', group: 'Task', unit: '%' },
    deductiveLogic: { name: 'Deductive logic', group: 'Task', unit: '%' },
    abductiveLogic: { name: 'Abductive logic', group: 'Task', unit: '%' },
    reachability: { name: 'Reachability', group: 'Task', unit: '%' },
    maxSumPath: { name: 'Max sum path', group: 'Task', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Model\s*\|\s*Arithmetic\s*\|/i.test(l));
    if (start === -1) throw new Error('DyVal All results table missing');
    const keys = [
      'arithmetic', 'linearEquation', 'booleanLogic', 'deductiveLogic',
      'abductiveLogic', 'reachability', 'maxSumPath',
    ] as const;
    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 8) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = num(cells[1 + idx]);
        if (v !== undefined) {
          metrics[k] = v;
          vals.push(v);
        }
      });
      if (!vals.length) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      rows.push({
        model: cells[0].replace(/^GPT4$/i, 'GPT-4'),
        score: mean,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`DyVal expected at least 4 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
