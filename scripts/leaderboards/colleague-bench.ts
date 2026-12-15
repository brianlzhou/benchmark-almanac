// Colleague-bench tests AI agents on 100 simulated enterprise collaboration tasks, run twice per model at high
// reasoning effort. Reads the official score table and 95% confidence intervals from zavo.ai/colleague-bench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://zavo.ai/colleague-bench';
const categories = ['Over-contacting', 'Wrong timing', 'Wrong person', 'Not replying', 'Loop left open',
  'Wrong channel', 'Poor follow-up', 'Wrong call on asking', 'Overstepping', 'Not escalating'];

function parseTokens(s: string): number | undefined {
  const m = s.trim().match(/^(\d+(?:\.\d+)?)([kKmM])?$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (m[2]?.toLowerCase() === 'k') return Math.round(n * 1000);
  if (m[2]?.toLowerCase() === 'm') return Math.round(n * 1_000_000);
  return Math.round(n);
}

const board: Leaderboard = {
  benchmark: 'colleague-bench',
  url: URL,
  feed: URL,
  terms: 'Zavo publishes Colleague-bench publicly and robots.txt allows / for search and reference use.',
  stats: {
    passes: { name: 'Pass rate', unit: '%', better: 'higher' },
    passAt1: { name: 'Pass@1', unit: '%', better: 'higher', note: 'Unrounded share of runs that pass.' },
    passAt2: { name: 'Pass@2', unit: '%', better: 'higher', note: 'Tasks passed at least once.' },
    passBoth: { name: 'Pass^2', unit: '%', better: 'higher', note: 'Tasks passed in both runs.' },
    ...Object.fromEntries(categories.map(name => ['failure:' + name, {
      name, unit: '%', note: 'Published distribution of failures across categories. The displayed percentages can sum to slightly above or below 100.',
    }])),
    turns: { name: 'Turns per task', unit: 'count', better: 'lower' },
    toolCalls: { name: 'Tool calls per task', unit: 'count', better: 'lower' },
  },
  chart: {
    title: 'Score versus cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const grids = tables(html);
    const table = grids.find(
      (t) => t[0]?.[0]?.text === 'Model' && t[0]?.[1]?.text === 'Score' && ['Passes', 'pass^2'].includes(t[0]?.[2]?.text),
    );
    if (!table || table.length < 15) throw new Error('Missing Colleague-bench results table');
    const heat = grids.find(t => t[0]?.slice(1).map(c => c.text).join('|') === categories.join('|'));
    const current = table[0][2].text === 'pass^2';
    const rates = new Map<string, Record<string, number>>();
    for (const match of html.matchAll(/<li\b([^>]*\bdata-pass1="[^"]+"[^>]*)>[\s\S]*?<span class="hb-board-name"[^>]*>([\s\S]*?)<\/span>/g)) {
      const name = text(match[2]);
      const attributes = Object.fromEntries([...match[1].matchAll(/data-(\w+)="([\d.]+)"/g)].map(m => [m[1], Number(m[2])]));
      if (!name || rates.has(name) || !['pass1','passatk','passk','score'].every(k => attributes[k] >= 0 && attributes[k] <= 1)) {
        throw new Error('Invalid Colleague-bench pass data');
      }
      rates.set(name, attributes);
    }

    const intervals = new Map<string, [number, number]>();
    for (const m of html.matchAll(
      /<span class="hb-board-name"[^>]*>([\s\S]*?)<\/span>[\s\S]*?95% interval\s+(\d+(?:\.\d+)?)%\s+to\s+(\d+(?:\.\d+)?)%/g,
    )) {
      const name = text(m[1]);
      const lo = Number(m[2]);
      const hi = Number(m[3]);
      if (name && Number.isFinite(lo) && Number.isFinite(hi)) intervals.set(name, [lo, hi]);
    }

    const rows: LeaderboardRow[] = table.slice(1).map((c) => {
      const model = c[0]?.text;
      const score = num(c[1]?.text);
      const shown = num(c[2]?.text);
      const ratesForModel = rates.get(model);
      // The current visible column is pass^2. The previous Passes column displayed pass@1 in whole percent.
      if (current && (!ratesForModel || Number((ratesForModel.passk * 100).toFixed(6)) !== shown ||
          Number((ratesForModel.score * 100).toFixed(6)) !== score)) throw new Error('Unmatched Colleague-bench pass data');
      const passes = current && ratesForModel ? Math.round(ratesForModel.pass1 * 100) : shown;
      const cost = num(c[3]?.text);
      const turns = num(c[4]?.text);
      const toolCalls = num(c[5]?.text);
      const tokens = c[6] ? parseTokens(c[6].text) : undefined;
      if (!model || score === undefined || passes === undefined || turns === undefined || toolCalls === undefined) {
        throw new Error(`Invalid Colleague-bench row: ${c.map((x) => x.text).join(' | ')}`);
      }
      const ci = intervals.get(model);
      const metrics: Record<string, number> = { passes, turns, toolCalls };
      if (ratesForModel) {
        metrics.passAt1 = Number((ratesForModel.pass1 * 100).toFixed(6));
        metrics.passAt2 = Number((ratesForModel.passatk * 100).toFixed(6));
        metrics.passBoth = Number((ratesForModel.passk * 100).toFixed(6));
      }
      const distribution = heat?.find(row => row[0].text === model);
      if (distribution) {
        categories.forEach((label, i) => {
          const cell = distribution[i+1]?.text;
          if (!/^\d+$/.test(cell)) throw new Error('Unexpected Colleague-bench distribution');
          metrics['failure:' + label] = Number(cell);
        });
      }
      return {
        model,
        score,
        low: ci?.[0],
        high: ci?.[1],
        setting: 'High reasoning effort',
        trials: 2,
        cost,
        tokens,
        metrics,
      };
    });
    return checked(rows, 15);
  },
};

export default board;
