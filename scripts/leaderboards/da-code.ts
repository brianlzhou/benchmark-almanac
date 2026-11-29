// DA-Code evaluates LLM agents on data science code generation across data wrangling, machine learning, and EDA tasks.
// The official project page publishes the main leaderboard table with Total accuracy (%), task and difficulty breakdowns, completion rate, average steps, and executable code rate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://da-code-bench.github.io/';

const board: Leaderboard = {
  benchmark: 'da-code',
  url: feed,
  feed,
  terms: 'The DA-Code authors publish the leaderboard table on GitHub Pages alongside EMNLP 2024 arXiv:2410.07331.',
  aliases: {
    'Deepseek-Coder-V2.5': 'deepseek-v2-5-sep-2024',
  },
  parts: {
    dw: { name: 'Data Wrangling', group: 'Task type' },
    ml: { name: 'Machine Learning', group: 'Task type' },
    eda: { name: 'Exploratory Data Analysis', group: 'Task type' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: {
    completionRate: { name: 'Completion rate', unit: '%', better: 'higher', note: 'Share of tasks where the agent produced a final submission.' },
    steps: { name: 'Average steps', unit: 'count', better: 'lower', note: 'Average trajectory steps per task.' },
    executableCode: { name: 'Executable code rate', unit: '%', better: 'higher', note: 'Share of generated code executions that ran without error.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const tables = html.match(/<table[\s\S]*?<\/table>/gi) ?? [];
    const target = tables.find((t) => /DW/i.test(t) && /EDA/i.test(t) && /Completion Rate/i.test(t));
    if (!target) throw new Error('Missing DA-Code leaderboard table');
    const trs = target.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(1)) {
      const cells = (tr.match(/<t[hd][\s\S]*?<\/t[hd]>/gi) ?? []).map((c) => text(c).replace(/\s+/g, ' ').trim());
      if (cells.length < 12) continue;
      const [, model, dwS, mlS, edaS, easyS, medS, hardS, totalS, compS, stepsS, execS] = cells;
      const score = Number(totalS);
      if (!model || !Number.isFinite(score)) continue;
      rows.push({
        model,
        score,
        metrics: {
          dw: Number(dwS),
          ml: Number(mlS),
          eda: Number(edaS),
          easy: Number(easyS),
          medium: Number(medS),
          hard: Number(hardS),
          completionRate: Number(compS),
          steps: Number(stepsS),
          executableCode: Number(execS),
        },
      });
    }
    if (rows.length < 7) throw new Error(`Expected at least 7 DA-Code rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
