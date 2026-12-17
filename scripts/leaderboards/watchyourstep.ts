import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { cleanLtxCellKeepMarks } from '../lib/boards/pb2-ax11-tables.ts';

const paper = 'https://arxiv.org/html/2612.26367v1';
const feed = 'https://maxileutschafft.github.io/WatchYourStep/static/data/paper_results.json';
const categories = {
  int: 'Model integrity', lay: 'Layout and parameters', req: 'Required motion', unm: 'No unintended motion',
  str: 'Strength', hous: 'Housing', part: 'Correct part usage', conf: 'No conflicting constraints',
  asm: 'Assemblability', man: 'Manufacturability',
};
const stats: Record<string, BoardStat> = {
  total: { name: 'Total tokens per task', unit: 'millions' },
  mean: { name: 'Mean time per task', unit: 'minutes', better: 'lower' },
  median: { name: 'Median time per task', unit: 'minutes', better: 'lower' },
  calls: { name: 'Harness tool calls', unit: 'count' },
  views: { name: 'Rendered views', unit: 'count' },
  queries: { name: 'Catalog queries', unit: 'count' },
  checks: { name: 'Checks written by the agent', unit: 'count' },
  failed: { name: 'Failed tool calls', unit: '%', better: 'lower' },
  valid: { name: 'Fully valid runs', unit: '%', better: 'higher', note: 'Runs passing every applicable check.' },
};
for (const [key, name] of Object.entries(categories)) {
  stats[key + 'Low'] = { name: name + ' lower 95% limit', unit: '%' };
  stats[key + 'High'] = { name: name + ' upper 95% limit', unit: '%' };
}
interface Entry {
  model: string;
  agent: string;
  runs: number;
  tasks: number;
  fully_valid: string;
  mean_check_pass: number;
  categories: Record<string, number>;
  ci: Record<string, [number, number]>;
  key?: string;
}

// Nested heading tables in the arXiv HTML interrupt a generic table parser.
// The article digest covers both the cells and the six-column order.
function line(grid: string, name: string, index: number) {
  const cells = grid.split(name)[1]?.match(/^(?:\s+[\d.]+\s+\[\d+, \d+\]){6}/)?.[0];
  if (!cells) throw new Error('WatchYourSTEP row ' + name);
  const [, score, low, high] = [...cells.matchAll(/([\d.]+) \[(\d+), (\d+)\]/g)][index];
  return { score: Number(score), low: Number(low), high: Number(high) };
}
export default {
  benchmark: 'watchyourstep', url: paper + '#S4.T4', feed, static: 'paper', harnesses: 'system',
  terms: 'The authors publish the aggregate results JSON on the project site and the intervals in arXiv:2612.26367.',
  parts: Object.fromEntries(Object.entries(categories).map(([key, name], i) =>
    [key, { name, group: i < 6 ? 'Function' : 'Design rules' }])),
  stats, measures: { valid: 'fully-valid' },
  headline: 'Tables 4 and 10 give the mean percentage of checks passed per run across 20 tasks. A fully valid run passes every applicable check.',
  async fetch(): Promise<LeaderboardRow[]> {
    const article = await checkedArticle(paper, '7b9888474de04fe59a61371150da510da4f5f7d5e19420912e994b82eb9fc4d5');
    const text = await fetchText(feed);
    if (createHash('sha256').update(text).digest('hex') !== '661e8daeaeec152a84a3b55180def9800b648be5bf7ad35f47fed673bf05c2b1')
      throw new Error('Check WatchYourSTEP paper results and validator version');
    const { leaderboard, ablations } = JSON.parse(text) as { leaderboard: Entry[]; ablations: Record<string, Entry[]> };
    function table(id: string) {
      const fig = article.split('<figure id="' + id + '"')[1]?.split('</figure>')[0];
      if (!fig) throw new Error('Missing ' + id);
      return cleanLtxCellKeepMarks(fig);
    }
    const main = table('S4.T4'), extra = table('A5.T10');
    function row(model: string, harness: string, setting: string, grid: string, index: number, item?: Entry) {
      const interval = line(grid, 'Checks passed per run', index);
      const score = item ? item.mean_check_pass : interval.score;
      if (Math.abs(score - interval.score) > 0.501) throw new Error('WatchYourSTEP mean check score');
      const metrics: Record<string, number> = {};
      if (item) {
        const fraction = item.fully_valid.match(/^(\d+)\/100$/);
        if (item.tasks !== 20 || item.runs !== 100 || !fraction) throw new Error('WatchYourSTEP run count');
        metrics.valid = Number(fraction[1]);
      } else {
        // Table 10 gives percentages for two 40-run plan-log settings absent from the JSON.
        metrics.valid = line(grid, 'Fully valid runs', index).score;
      }
      for (const [key, label] of Object.entries(categories)) {
        const part = line(grid, label, index);
        metrics[key] = item?.categories[key] ?? part.score;
        metrics[key + 'Low'] = item?.ci[key][0] ?? part.low;
        metrics[key + 'High'] = item?.ci[key][1] ?? part.high;
      }
      return { model, harness, setting, score, metrics, low: interval.low, high: interval.high, trials: item ? 5 : 2 };
    }
    // The site lists each maker's harness before OpenCode. Table 4 groups by model.
    const out = leaderboard.map((e, i) => row(e.model, e.agent, i < 4 ? 'medium' : 'high', main, [0, 2, 1, 3, 4, 5][i], e));
    const settings = ['medium', 'high', 'high, checklist', 'high, tools', 'high, checklist and tools', 'high, checklist, tools and plan log'];
    for (const [model, harness] of [['Claude Opus 5.5', 'Claude Code'], ['GPT-6 Astra', 'Codex']]) {
      const grid = extra.split(model)[1];
      const items = ablations[model];
      if (!grid || items.length !== 5 || items[0].key !== 'base_medium') throw new Error('Check WatchYourSTEP ablations');
      // The first column repeats Table 4.
      for (let i = 1; i < 6; i++) out.push(row(model, harness, settings[i], grid, i, items[i]));
    }
    // The HTML places Tables 12 and 13 immediately before their figure captions.
    const before = (id: string) => cleanLtxCellKeepMarks(article.split('<figure id="' + id + '"')[0].split('</figure>').at(-1)!);
    const resources = [...before('A5.T12').matchAll(/(?:Baseline medium|Baseline high|Checklist \+ tools|Checklist|Tools|Plan log) (100|40) ([\d.]+) (\d+) ([\d.]+) ([\d.]+) ([\d.]+)/g)];
    const tools = before('A5.T13');
    const uses = (label: string) => {
      const cells = tools.split(label)[1]?.match(/^(?: [\d.]+){6}/)?.[0].trim().split(' ').map(Number);
      if (!cells || cells.length !== 6 || !cells.every(Number.isFinite)) throw new Error('WatchYourSTEP resources ' + label);
      return cells;
    };
    if (resources.length !== 16 || out.length !== 16) throw new Error('WatchYourSTEP configurations');
    const calls = uses('Harness tool calls'), views = uses('Views (rendered images)'), queries = uses('Catalog queries');
    const checks = uses('Own checks of the model'), fail = uses('Failed tool calls (%)');
    const output = uses('Output tokens (k)'), minutes = uses('Run time (min)');
    // Six baseline systems, then five ablations each for Claude Code and Codex.
    // Section 4 names high effort for Kimi and DeepSeek on their baseline.
    return out.map((r, i) => {
      const slot = [0, 6, 12, 13, 14, 15, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11][i];
      const [, runs, total, generated, cost, mean, median] = resources[slot].map(Number);
      if (runs !== 20 * r.trials) throw new Error('WatchYourSTEP trial count');
      Object.assign(r.metrics, { total, mean, median });
      if (i < 6) {
        const j = [0, 2, 1, 3, 4, 5][i];
        if (output[j] !== generated || minutes[j] !== mean) throw new Error('WatchYourSTEP tool-use order');
        Object.assign(r.metrics, { calls: calls[j], views: views[j], queries: queries[j], checks: checks[j], failed: fail[j] });
      }
      return { ...r, cost, tokens: generated * 1000 };
    });
  },
} satisfies Leaderboard;
