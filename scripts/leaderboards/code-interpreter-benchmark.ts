// The source reports no overall score. The headline is the plain mean of the 3 execution accuracy tasks (Math, Visualization-Hard, Visualization-Easy), computed by this importer.
// Reads the official QwenLM/Qwen-Agent code_interpreter README tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/QwenLM/Qwen-Agent/main/benchmark/code_interpreter/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'code-interpreter-benchmark',
  url: 'https://github.com/QwenLM/Qwen-Agent/tree/main/benchmark/code_interpreter',
  feed: FEED,
  static: 'paper',
  terms: 'Public official results published by Qwen in the QwenLM/Qwen-Agent repository on GitHub (Apache 2.0).',
  headline: 'The README reports Math, Visualization-Hard, and Visualization-Easy accuracies separately, so this is the plain mean of all three.',
  parts: {
    math: 'Math accuracy',
    visHard: 'Visualization-Hard accuracy',
    visEasy: 'Visualization-Easy accuracy',
  },
  stats: {
    generalExecutableRate: { name: 'General executable rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(FEED);
    const allTables = tables(source).map((t) => t.map((r) => r.map((c) => c.text.trim())));
    const t0 = allTables[0];
    if (!t0 || !/Version 20231206/i.test(t0.slice(0, 3).flat().join(' | '))) {
      throw new Error('Code Interpreter Benchmark table 0 changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t0.slice(3)) {
      const model = r[0]?.trim();
      const math = num(r[1]);
      const visHard = num(r[2]);
      const visEasy = num(r[3]);
      if (!model || math === undefined || visHard === undefined || visEasy === undefined) continue;
      const metrics: Record<string, number> = { math, visHard, visEasy };
      const exec = num(r[4]);
      if (exec !== undefined) metrics.generalExecutableRate = exec;
      rows.push({
        model,
        setting: 'Version 20231206',
        score: r2((math + visHard + visEasy) / 3),
        metrics,
      });
    }
    const t1 = allTables[1];
    if (t1 && /Judger Model/i.test(t1.slice(0, 3).flat().join(' | '))) {
      for (const r of t1.slice(3)) {
        const model = r[0]?.trim();
        const math = num(r[1]);
        const visHard = num(r[2]);
        const visEasy = num(r[3]);
        if (!model || math === undefined || visHard === undefined || visEasy === undefined) continue;
        const metrics: Record<string, number> = { math, visHard, visEasy };
        const exec = num(r[4]);
        if (exec !== undefined) metrics.generalExecutableRate = exec;
        rows.push({
          model,
          setting: 'Qwen-VL-Plus judge',
          score: r2((math + visHard + visEasy) / 3),
          metrics,
        });
      }
    }
    return checked(rows, 5);
  },
};

export default board;
