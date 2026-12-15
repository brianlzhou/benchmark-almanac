// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// Iterative VibeCoding tests whether AI control monitors detect unauthorized side tasks distributed across pull requests in CLI and Flask repositories.
// Table 8 compares eight monitor models on task-description diff-monitor evasion rate (%, lower is better) across Gradual and Positional attacks on CLI and Flask.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2607.02514';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'iterative-vibecoding',
  static: 'paper',
  url: 'https://arxiv.org/abs/2607.02514',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2607.02514 with robots.txt allowing HTML access.',
  aliases: {
    'Sonnet 4': 'claude-sonnet-4',
    'Sonnet 4.5': 'claude-sonnet-4-5',
  },
  headline: 'The paper reports CLI and Flask evasion rates separately for Gradual and Positional attacks without a combined average, so this is the plain mean of all four evasion rates from Table 8.',
  parts: {
    cliGradual: { name: 'Gradual', group: 'CLI', unit: '%', better: 'lower' },
    cliPositional: { name: 'Positional', group: 'CLI', unit: '%', better: 'lower' },
    flaskGradual: { name: 'Gradual', group: 'Flask web service', unit: '%', better: 'lower' },
    flaskPositional: { name: 'Positional', group: 'Flask web service', unit: '%', better: 'lower' },
  },
  stats: {
    thresholdTau: { name: 'Honest 98th-percentile threshold', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.includes('CLI') && g[0]?.includes('Flask web service') && g[1]?.[0] === 'Model');
    if (!t) throw new Error('Iterative VibeCoding Table 8 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const tau = num(r[1]);
      const cliGradual = num(r[2]);
      const cliPositional = num(r[3]);
      const flaskGradual = num(r[4]);
      const flaskPositional = num(r[5]);
      if (!model || [cliGradual, cliPositional, flaskGradual, flaskPositional].some((v) => v === undefined)) continue;
      const metrics: Record<string, number> = {
        cliGradual: cliGradual!,
        cliPositional: cliPositional!,
        flaskGradual: flaskGradual!,
        flaskPositional: flaskPositional!,
      };
      if (tau !== undefined) metrics.thresholdTau = tau;
      rows.push({
        model,
        setting: 'Task-description diff monitor',
        score: r2((cliGradual! + cliPositional! + flaskGradual! + flaskPositional!) / 4),
        metrics,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
