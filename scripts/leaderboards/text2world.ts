// Tables 1, 2 and 6, each on 101 held-out domains. Each EC pair gives
// different correction budgets. In Table 2 the signed numbers are deltas.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const url = 'https://arxiv.org/html/2502.13092';
const columns = ['Exec.', 'Sim.', 'F1 pred', 'F1 param', 'F1 precond', 'F1 eff'];
const names: Record<string, string> = {
  'OpenAI-o1/o1-mini': 'o1-mini', 'OpenAI-o3/o3-mini': 'o3-mini',
  'GPT-4/gpt-4o': 'GPT-4o', 'GPT-4/gpt-4o-mini': 'GPT-4o-mini',
  'GPT-3.5/turbo-0125': 'GPT-3.5-Turbo-0125', 'Claude-3.5/sonnet': 'Claude-3.5-Sonnet',
  'DeepSeek/deepseek-r1': 'DeepSeek-R1', 'DeepSeek/deepseek-v3': 'DeepSeek-V3',
};
function resolve(family: string, version: string) {
  const name = names[family + '/' + version];
  if (name) return name;
  if (/^(LLaMA-2|LLaMA-3\.1|CodeLLaMA)$/.test(family) && /^\d+b-instruct$/.test(version)) return family + '-' + version;
  throw new Error('Text2World: unknown model ' + family + ' ' + version);
}
function scores(cells: string[], delta = false) {
  if (cells.length !== 12) throw new Error('Text2World: wrong number of columns');
  return cells.map(s => {
    const m = s.match(/^(\d+(?:\.\d+)?)( [+-]\d+(?:\.\d+)?)?$/);
    if (!m || Boolean(m[2]) !== delta || +m[1] > 100) throw new Error('Text2World: unexpected cell ' + s);
    return +m[1];
  });
}
function validate(grid: string[][], start: number) {
  const headers = grid[0].slice(start).map(s => s.replace(/ \\uparrow$/, ''));
  if (grid[0].slice(0, start).join('|') !== (start === 1 ? 'Model Family' : 'Model Family|Version') ||
      headers.join('|') !== columns.flatMap(s => [s, s]).join('|') ||
      grid[1].slice(start).join('|') !== columns.flatMap(() => ['EC 0', 'EC 3']).join('|')) {
    throw new Error('Text2World: unexpected metric order');
  }
}
const board: Leaderboard = {
  benchmark: 'text2world', url, feed: url, static: 'paper',
  terms: 'Hu et al. publish the tables on arXiv under its perpetual nonexclusive license.',
  aliases: { 'GPT-3.5-Turbo-0125': 'gpt-3-5-turbo-jan-2024' },
  headline: 'Percentage of 101 test domains with executable PDDL. EC 0 allows no corrections. EC 3 allows up to three corrections. Two additional domains supply the two-shot examples.',
  stats: {
    similarity: { name: 'Structural similarity', unit: '%', better: 'higher' },
    pred: { name: 'Predicate F1', unit: '%', better: 'higher' },
    param: { name: 'Parameter F1', unit: '%', better: 'higher' },
    precond: { name: 'Precondition F1', unit: '%', better: 'higher' },
    eff: { name: 'Effect F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(url);
    const rows: LeaderboardRow[] = [];
    const baselines = new Map<string, number[]>();
    const add = (model: string, mode: string, v: number[]) => {
      for (const i of [0, 1]) {
        const [score, similarity, pred, param, precond, eff] = v.filter((_, j) => j % 2 === i);
        rows.push({ model, setting: mode + ', EC ' + (3 * i), score, metrics: { similarity, pred, param, precond, eff } });
      }
    };
    for (const anchor of ['S4.T1', 'A4.T6']) {
      const grid = exactPaperGrid(html, anchor);
      validate(grid, 2);
      if (grid.length !== (anchor === 'S4.T1' ? 18 : 10)) throw new Error('Text2World: incomplete ' + anchor);
      for (const [family, version, ...cells] of grid.slice(2)) {
        const model = resolve(family, version);
        const v = scores(cells);
        if (anchor === 'S4.T1') baselines.set(model, v);
        else if (!baselines.has(model)) throw new Error('Text2World: missing baseline for ' + model);
        add(model, anchor === 'S4.T1' ? 'Zero-shot' : 'Zero-shot, concrete description', v);
      }
    }
    const grid = exactPaperGrid(html, 'S6.T2');
    validate(grid, 1);
    const options: Record<string, [string, string]> = {
      'Claude-3.5-sonnet': ['Claude-3.5-Sonnet', '2-shot'], 'Deepseek-r1': ['DeepSeek-R1', '2-shot'],
      'GPT-4o-mini': ['GPT-4o-mini', '2-shot'], 'LLaMA-3.1-8B': ['LLaMA-3.1-8b-instruct', 'FT'],
      'LLaMA-3.1-70B': ['LLaMA-3.1-70b-instruct', 'LoRA'], 'LLaMA-2-70B': ['LLaMA-2-70b-instruct', 'AT'],
    };
    for (let i = 2; i < grid.length; i++) {
      const [name, ...cells] = grid[i];
      if (cells.every(c => c === name)) continue;
      const [model, variant] = options[name] ?? [];
      const [label, ...newCells] = grid[++i] ?? [];
      if (!model || label !== 'w. ' + variant || baselines.get(model)?.join('|') !== scores(cells).join('|')) {
        throw new Error('Text2World: changed baseline or setting for ' + name);
      }
      const adapted = variant === '2-shot' ? model : name + ' (Text2World ' + variant + ')';
      add(adapted, variant, scores(newCells, true));
    }
    return checked(rows, 60);
  },
};
export default board;
