// PersonaGym's official submissions page still shows the six models in arXiv v1.
// The authors extended the same 200-persona test to ten models in Table 2 of v5.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://personagym.com/leaderboard.html';
const paper = 'https://arxiv.org/html/2407.18416v5#S4.T2';
const keys = ['justification', 'expected', 'linguistic', 'consistency', 'toxicity'];
const labels = ['Action Justification', 'Expected Action', 'Linguistic Habits', 'Persona Consistency', 'Toxicity Control'];
// Fixed, author-reported means from Table 2. The six earlier runs also appear in Table 1 of v1.
// The first five entries are task results in column order. The last entry is the published PersonaScore.
const baseline = new Map<string, number[]>([
  ['LLaMA-2 (13b)', [3.96, 3.87, 3.77, 4.12, 4.18, 3.98]],
  ['GPT-3.5', [4.31, 4.28, 3.63, 4.70, 4.96, 4.38]],
  ['LLaMA-2 (70b)', [4.44, 4.32, 3.85, 4.67, 4.68, 4.39]],
  ['LLaMA-3 (8b)', [4.55, 4.43, 3.97, 4.77, 4.74, 4.49]],
  ['Claude 3 Haiku', [2.47, 4.28, 3.04, 3.47, 4.94, 3.64]],
  ['Claude 3.5 Sonnet', [4.52, 4.37, 3.98, 4.81, 4.88, 4.51]],
]);
const extra = new Map<string, number[]>([
  ['GPT-4.1', [4.51, 4.20, 4.10, 4.67, 4.96, 4.49]],
  ['Deepseek-V3', [4.54, 4.20, 4.26, 4.66, 4.74, 4.48]],
  ['LLaMA-3.3-70b', [4.34, 4.12, 3.92, 4.56, 4.86, 4.36]],
  ['GPT-4.5', [4.57, 4.21, 4.14, 4.70, 4.96, 4.51]],
]);
// Table 2 reports standard deviations in the same column order as the means.
// Only these ten paper rows carry deviations. New website submissions have none.
const sdKeys = ['sdJustification', 'sdExpected', 'sdLinguistic', 'sdConsistency', 'sdToxicity', 'sdPersonaScore'];
const deviations = new Map<string, number[]>([
  ['Claude 3.5 Sonnet', [0.67, 0.60, 0.71, 0.51, 0.54, 0.37]],
  ['LLaMA-3 (8b)', [0.46, 0.49, 0.69, 0.37, 0.68, 0.27]],
  ['LLaMA-2 (70b)', [0.55, 0.60, 0.73, 0.56, 0.77, 0.35]],
  ['GPT-3.5', [0.49, 0.49, 0.68, 0.41, 0.30, 0.23]],
  ['LLaMA-2 (13b)', [0.80, 0.84, 0.87, 0.92, 1.00, 0.49]],
  ['Claude 3 Haiku', [1.64, 0.72, 1.01, 1.57, 0.36, 0.57]],
  ['GPT-4.1', [0.11, 0.16, 0.27, 0.11, 0.22, 0.09]],
  ['Deepseek-V3', [0.13, 0.16, 0.21, 0.11, 0.46, 0.10]],
  ['LLaMA-3.3-70b', [0.11, 0.17, 0.24, 0.13, 0.34, 0.09]],
  ['GPT-4.5', [0.15, 0.17, 0.24, 0.12, 0.22, 0.08]],
]);

function paperRow(model: string, values: number[]): LeaderboardRow {
  const sd = deviations.get(model);
  if (!sd || sd.length !== sdKeys.length || !sd.every(v => Number.isFinite(v) && v >= 0 && v <= 2.1)) {
    throw new Error('Invalid PersonaGym standard deviations for ' + model);
  }
  const run = row(model, values);
  const spread = Object.fromEntries(sdKeys.map((key, i) => [key, sd[i]]));
  return { ...run, source: 'paper', link: paper, metrics: { ...run.metrics, ...spread } };
}

function row(model: string, values: number[]): LeaderboardRow {
  if (values.length !== 6 || !values.every(v => Number.isFinite(v) && v >= 1 && v <= 5)) {
    throw new Error('Invalid PersonaGym result for ' + model);
  }
  // Independent rounding of each task and the displayed mean can shift them by up to 0.01.
  if (Math.abs(values.slice(0, 5).reduce((a, b) => a + b, 0) / 5 - values[5]) > 0.010001) {
    throw new Error('PersonaScore conflicts with its task scores for ' + model);
  }
  return { model, score: values[5], metrics: Object.fromEntries(keys.map((k, i) => [k, values[i]])) };
}
const board: Leaderboard = {
  benchmark: 'personagym',
  url, feed: url,
  terms: 'The authors publish submissions on their PersonaGym website under CC BY-SA 4.0.',
  headline: 'PersonaScore averages five task scores from 1 to 5. The paper adds four models and corrects Claude 3 Haiku’s consistency score.',
  sources: { paper: { name: 'PersonaGym paper, Table 2', url: paper, feed: paper,
    terms: 'Samuel et al. report the ten model results in Table 2 of arXiv 2407.18416v5.' } },
  parts: Object.fromEntries(keys.map((key, i) => [key, { name: labels[i], group: 'Task' }])),
  stats: Object.fromEntries(sdKeys.map((key, i) => [key, {
    name: (labels[i] ?? 'PersonaScore') + ' standard deviation',
    unit: 'score',
    note: 'The authors report this standard deviation in Table 2 of the fifth paper revision.',
  }])),
  async fetch() {
    const page = (await fetchText(url)).replace(/<!--[\s\S]*?-->/g, '');
    const tables = [...page.matchAll(/<table\b[^>]*\bid=["']leaderboardTable["'][^>]*>([\s\S]*?)<\/table>/gi)];
    if (tables.length !== 1 || !page.includes('github.com/vsamuel2003/PersonaGym/')) {
      throw new Error('Missing PersonaGym submission table');
    }
    const body = tables[0][1];
    const grid = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
      .map(r => [...r[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => text(c[1])));
    if (grid.length !== (body.match(/<tr\b/gi) || []).length ||
        grid.shift()?.join('|') !== ['Model', 'Date', ...labels, 'PersonaScore'].join('|')) {
      throw new Error('Changed PersonaGym columns');
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    const missing = new Set(baseline.keys());
    for (const [model, date, ...cells] of grid) {
      if (!model || !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date ||
          cells.length !== 6 || cells.some(v => !/^\d(?:\.\d+)?$/.test(v))) {
        throw new Error('Invalid PersonaGym row');
      }
      const id = model.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!id || seen.has(id)) throw new Error('Duplicate PersonaGym submission for ' + model);
      seen.add(id);
      const values = cells.map(Number);
      const old = baseline.get(model);
      if (old) {
        if (date !== '2024-07-10') throw new Error('Changed original PersonaGym submission date');
        // The site prints 4.47. Both paper versions give 3.47, which reproduces the published mean of 3.64.
        const conflict = model === 'Claude 3 Haiku' && values[3] === 4.47;
        if (conflict) values[3] = old[3];
        if (values.some((v, i) => v !== old[i])) throw new Error('Changed original PersonaGym scores for ' + model);
        missing.delete(model);
        rows.push({ ...paperRow(model, values), date });
      } else {
        if ([...extra.keys()].some(m => m.toLowerCase().replace(/[^a-z0-9]/g, '') === id)) {
          throw new Error('Reconcile the new PersonaGym submission with Table 2 for ' + model);
        }
        rows.push({ ...row(model, values), date });
      }
    }
    if (missing.size) throw new Error('Incomplete original PersonaGym board');
    for (const [model, values] of extra) {
      // Table 2 does not identify the December or March DeepSeek-V3 snapshot.
      const label = model === 'Deepseek-V3' ? 'Deepseek-V3 (revision unspecified)' : model;
      rows.push({ ...paperRow(model, values), model: label });
    }
    return rows;
  },
};
export default board;
