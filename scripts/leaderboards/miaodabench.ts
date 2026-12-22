// Table 5 ranks models by Excellent Rate. Tables 6 and 9 report usable and aesthetic
// rates on slices, so those measurements must not enter the Excellent Rate ranking.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const PAPER = 'https://arxiv.org/html/2612.32326v1';
const ids = new Map([
  ['Qwen3.8-Max', 'qwen/qwen3.8-max-0902'], ['Kimi K3', 'moonshotai/kimi-k3'],
  ['Claude Opus 4.8', 'anthropic/claude-opus-4.8'], ['HY4-Preview', 'tencent/hy4-preview'],
  ['Qwen3.8-Flash', 'qwen/qwen3.8-flash'], ['DeepSeek-V4-Pro-0813', 'deepseek/deepseek-v4-pro-0813'],
  ['GLM-5.3', 'z-ai/glm-5.3'], ['DeepSeek-V4-Flash-0731', 'deepseek/deepseek-v4-flash-0731'],
  ['Qwen3.8-27B', 'qwen/qwen3.8-27b'],
]);
const names = { game: 'Game', web: 'Web', tool: 'Tool', mini: 'Mini Program', mobile: 'Mobile App' };
const joint = ['web', 'tool', 'game', 'mobile', 'mini'] as const;
const rate = (name: string): BoardStat => ({ name, unit: '%', better: 'higher' });
const stats: Record<string, BoardStat> = {
  usable: rate('Usable rate'), aestheticMean: { name: 'Aesthetic mean', unit: 'score', better: 'higher' },
  aestheticPass: rate('Aesthetic pass rate'),
};
for (const [key, name] of Object.entries(names)) {
  stats['usable_' + key] = rate('Usable rate · ' + name);
  for (let i = 1; i <= 4; i++) {
    const suffix = '_' + key + '_d' + i;
    stats['usable' + suffix] = rate('Usable rate · ' + name + ' D' + i);
    stats['positive' + suffix] = rate('Aesthetic positive rate · ' + name + ' D' + i);
  }
}
function figure(html: string, id: string, count = 1) {
  const sections = html.split('<figure id="' + id + '"');
  const end = sections[1]?.indexOf('</figure>') ?? -1;
  if (sections.length !== 2 || end < 0) throw new Error('Missing MiaodaBench figure ' + id);
  const grids = paperTables(sections[1].slice(0, end)).map(table => table.map(row => row.map(cell => cell.text)));
  if (grids.length !== count) throw new Error('MiaodaBench table count changed: ' + id);
  return grids;
}
function value(cell: string, digits: number) {
  if (!(digits ? new RegExp('^\\d+\\.\\d{' + digits + '}$') : /^\d+$/).test(cell) || +cell > 100)
    throw new Error('Bad MiaodaBench value: ' + cell);
  return +cell;
}

export function miaodaBench(html: string): LeaderboardRow[] {
  const page = text(html);
  if (!page.includes('full 184 184 -task denominator per model') || !page.includes('MAX_TOOL_STEPS = 150') ||
      !page.includes('up to four independent construction rollout attempts per case (evaluating the first valid sealed build)') ||
      !page.includes('fixed Code Arena construction scaffold') || !page.includes('Each cell reports usable / positive'))
    throw new Error('MiaodaBench protocol changed');
  const [main] = figure(html, 'S6.T5');
  const [categories] = figure(html, 'S6.T6');
  const [settings] = figure(html, 'A2.T11');
  if (main.length !== 11 || categories.length !== 11 || settings.length !== 10 ||
      main[0].join('|') !== 'Model|Excellent (%)|Usable (%)|Aesthetic Mean|Aesthetic Pass (%)' ||
      categories[0].join('|') !== 'Model|Game (49)|Web (47)|Tool (40)|Mini Prog. (36)|Mobile App (12)' ||
      settings[0].join('|') !== 'Model|OpenRouter Model ID|Reasoning Effort|Temp.|Context' ||
      main[10][0] !== 'Field Mean' || categories[10][0] !== 'Category Mean')
    throw new Error('MiaodaBench headings or totals changed');

  const matrices = new Map<string, Record<string, number>>();
  for (const [label, fields, ...bands] of figure(html, 'S7.T9', 9)) {
    // Table 9 shortens the two DeepSeek names only. Table 11 supplies their dated IDs.
    const model = label[0] === 'DeepSeek-V4-Pro' ? 'DeepSeek-V4-Pro-0813'
      : label[0] === 'DeepSeek-V4-Flash' ? 'DeepSeek-V4-Flash-0731' : label[0];
    if (label.length !== 1 || !ids.has(model) || matrices.has(model) || fields?.join('|') !== '|Web|Tool|Game|Mobi|Mini' || bands.length !== 4)
      throw new Error('MiaodaBench Table 9 changed');
    const metrics: Record<string, number> = {};
    bands.forEach(([band, ...cells], i) => {
      if (band !== 'D' + (i + 1) || cells.length !== 5) throw new Error('MiaodaBench difficulty changed');
      cells.forEach((cell, j) => {
        const pair = cell.split(/\s*\/\s*/);
        if (pair.length !== 2) throw new Error('MiaodaBench joint rate changed');
        const suffix = '_' + joint[j] + '_d' + (i + 1);
        metrics['usable' + suffix] = value(pair[0], 0);
        metrics['positive' + suffix] = value(pair[1], 0);
      });
    });
    matrices.set(model, metrics);
  }

  const rows = main.slice(1, -1).map((cells, index) => {
    const [model, excellent, usable, mean, pass] = cells;
    const [name, ...rates] = categories[index + 1];
    const [runner, id, ...args] = settings[index + 1];
    if (cells.length !== 5 || rates.length !== 5 || model !== name || runner !== model ||
        !matrices.has(model) || ids.get(model) !== id || args.join('|') !== 'xhigh|0.95|1M')
      throw new Error('MiaodaBench model or settings changed: ' + model);
    const score = value(excellent, 1);
    const metrics: Record<string, number> = { usable: value(usable, 1), aestheticMean: value(mean, 2),
      aestheticPass: value(pass, 1), ...matrices.get(model) };
    if (score > metrics.usable) throw new Error('Excellent rate exceeds usable rate');
    Object.keys(names).forEach((key, i) => { metrics['usable_' + key] = value(rates[i], 0); });
    // Four attempts is a ceiling. Only the first valid build is evaluated.
    return { model, score, metrics, harness: 'Code Arena', setting: 'xhigh · temperature 0.95 · 1M context · 150 tool steps · up to 4 attempts' };
  });
  return checked(rows, 9);
}

const board: Leaderboard = {
  benchmark: 'miaodabench', url: PAPER + '#S6.T5', feed: PAPER, terms: PAPER_TERMS,
  static: 'paper', reference: ['Code Arena'], stats,
  aliases: { 'Qwen3.8-Max': 'qwen3-8-max-0902' },
  async fetch() { return miaodaBench(await paperHtml(PAPER)); },
};
export default board;
