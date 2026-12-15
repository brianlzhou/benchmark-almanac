// The original comparison baselines all require user intervention. Figure 2C gives
// the per-task cycle counts for the fully autonomous system. The second paper's
// specialized column quotes 11 successes, in conflict with the authors' own 12.
import type { Leaderboard, BoardStat, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://www.nature.com/articles/s44387-025-00057-z';
const image = 'https://media.springernature.com/lw685/springer-static/image/art%3A10.1038%2Fs44387-025-00057-z/MediaObjects/44387_2025_57_Fig2_HTML.png';
const fingerprint = '09806a1a496bef85427abb5f8fc544583f3b35b5f7a864c05b668f9abf80c763';
const comparison = 'https://arxiv.org/html/2609.03718';
const cycles = [2, 3, 2, 1, 1, 1, 1, 1, 1, 5, 4, 10];
const stats: Record<string, BoardStat> = { solved: { name: 'Tasks solved', unit: 'count', better: 'higher' } };
for (let i = 1; i <= 12; i++) stats['cycles' + i] = { name: 'Level ' + i + ' iterations to success', unit: 'count', better: 'lower' };

const board: Leaderboard = {
  benchmark: 'mcp-sim-physics-simulation', static: 'paper', url: feed, feed, stats, harnesses: 'system',
  terms: 'Park et al., npj Artificial Intelligence, Figure 2 and Results. The article and figure licence applies.',
  headline: 'Success is the percentage of 12 FEniCS tasks solved. The comparison paper uses the benchmark convergence check.',
  async fetch() {
    const article = await fetchText(feed);
    const original = text(article);
    if (!original.includes('MCP-SIM solved all 12/12 tasks.') || !original.includes('executed using GPT-4o') ||
        !article.includes('44387_2025_57_Fig2_HTML.png')) throw new Error('Changed MCP-SIM source');
    const rows: LeaderboardRow[] = await chartRows(image, fingerprint, [{
      model: guardW4Snapshot('GPT-4o'), harness: 'MCP-SIM', setting: 'Full MCP', score: 100,
      metrics: { solved: 12, ...Object.fromEntries(cycles.map((n, i) => ['cycles' + (i + 1), n])) },
      link: feed + '#Fig2',
    }]);
    const report = await paperHtml(comparison);
    const table = grid(tables(report)[0]);
    const [row] = table.filter(x => x[0] === 'MCP-SIM (12)');
    if (table[0].join('|') !== 'Benchmark|Specialized (paper)|Claude Opus 4.6|GPT-5.5|DeepSeek V4|Qwen3.5-Plus' ||
        row?.length !== 6 || !text(report).includes('under the benchmark’s own convergence check')) {
      throw new Error('Changed CAE harness comparison');
    }
    const harnesses = ['Claude Code', 'Codex CLI', 'CodeWhale (DeepSeek-TUI)', 'opencode'];
    for (const [i, harness] of harnesses.entries()) {
      const model = table[0][i + 2];
      const result = /^(\d+(?:\.\d+)?)% \((\d+)\)$/.exec(row[i + 2]);
      if (!result || !text(report).split(harness).slice(1).some(s => s.slice(0, 105).includes('driving ' + model)) ||
          Number(result[2]) > 12 || Math.abs(Number(result[1]) - Number(result[2]) * 100 / 12) > 0.051) {
        throw new Error('Missing MCP-SIM configuration for ' + harness);
      }
      rows.push({ model: model === 'DeepSeek V4' ? 'DeepSeek V4 (variant unspecified)' : model,
        harness, setting: 'Direct Baseline', score: Number(result[1]), metrics: { solved: Number(result[2]) },
        link: comparison + '#S4.T1' });
    }
    return checked(rows, 5);
  },
};
board.terms += ' ' + PAPER_TERMS;
export default board;
