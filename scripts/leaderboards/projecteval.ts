// The authors' site combines three releases. ProjectEvalPlus and ProjectEvalM
// use different tasks. Join the two original tables by the entire run.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal } from '../lib/boards/official-table-columns.ts';

const url = 'https://ryanloil.github.io/ProjectEval/';
const feed = url + 'execution.csv';
const levels = ['Cascade-Level1', 'Cascade-Level2', 'Direct-Level1', 'Direct-Level2', 'Direct-Level3'];
const execution = [...levels.slice(0, 2), 'Cascade-Avg', ...levels.slice(2), 'Direct-Avg', 'All-Avg'];
const fields = ['Model', 'Modality', 'Source', 'Output Format', 'Report By', 'Report Date'];
const parts = { cascadeLevel1: 'Cascade level 1', cascadeLevel2: 'Cascade level 2', cascadeAverage: 'Cascade average',
  directLevel1: 'Direct level 1', directLevel2: 'Direct level 2', directLevel3: 'Direct level 3', directAverage: 'Direct average' };
const keys = ['cascade1', 'cascade2', 'direct1', 'direct2', 'direct3'];
const passKeys = ['passAt1CascadeLevel1', 'passAt1CascadeLevel2', 'passAt1DirectLevel1', 'passAt1DirectLevel2', 'passAt1DirectLevel3'];
const suffixes = new Map([['CL', 'Checklist'], ['SK', 'Skeleton'], ['Code', 'Code'], ['PV', 'ParameterValues']]);
const objective: string[] = [];
const stats: Record<string, BoardStat> = {
  costPerRound: { name: 'Average cost per round', unit: 'usd', better: 'lower' },
};
for (const [i, level] of levels.entries()) {
  const part = Object.values(parts)[i < 2 ? i : i + 1];
  stats[passKeys[i]] = { name: part + ' · Pass@1', unit: '%', better: 'higher' };
  for (const [short, name] of [['CL', 'Checklist'], ['SK', 'Skeleton'], ['Code', 'Code'], ['PV', 'Parameter values']]) {
    if (short === 'CL' && i > 0 || short === 'SK' && i > 1) continue;
    objective.push(level + '-' + short);
    stats[keys[i] + suffixes.get(short)!] = { name: part + ' · ' + name + ' similarity', unit: '%', better: 'higher' };
  }
}

// Table 7, https://arxiv.org/abs/2503.07010. The format tab of
// https://github.com/RyanLoil/ProjectEval/blob/578b2055d5bb402657d8f382440b7a6fb3ebe396/official-result/projecteval-result.xlsx
// gives all five Pass@1 values at higher precision. The result-query and pilot
// tabs identify the GPT-3.5 run as 0125. Match the date and all eight printed
// Pass@5 results before adding either the extra values or the model version.
const paper = new Map<string, number[]>(Object.entries({
  'Llama-2-7B': [0.0, 0.3521127, 1.056338, 0.0, 0.3521127, 0.0, 0.07, 0.04, 0.28, 0.0, 0.07, 0.12, 0.08],
  'Llama-3.1-7B': [0.7042254, 0.7042254, 0.3521127, 0.7042254, 1.056338, 0.28, 0.28, 0.28, 0.14, 0.28, 0.42, 0.28, 0.28],
  'Llama-3.2-3B': [0.7042254, 0.3521127, 0.3521127, 0.0, 0.0, 0.21, 0.14, 0.18, 0.14, 0.0, 0.0, 0.05, 0.1],
  'Phi-3-14B': [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  'Phi-4-14B': [0.3521127, 1.056338, 4.2253521, 1.4084507, 4.2253521, 0.14, 0.56, 0.35, 1.76, 1.13, 2.04, 1.64, 1.13],
  'Gemma-7B': [1.4084507, 1.4084507, 1.056338, 0.7042254, 1.056338, 0.99, 1.06, 1.02, 0.56, 0.63, 0.49, 0.56, 0.75],
  'Gemma-2-9B': [2.1126761, 2.4647887, 2.1126761, 1.056338, 1.056338, 1.69, 1.06, 1.37, 1.34, 0.56, 0.63, 0.85, 1.06],
  'Mistral-7B-v0.3': [2.1126761, 1.7605634, 1.4084507, 1.4084507, 0.7042254, 1.48, 1.06, 1.27, 0.92, 0.99, 0.56, 0.82, 1.0],
  'GPT-3.5-turbo': [2.4647887, 2.4647887, 2.4647887, 2.4647887, 6.6901408, 2.39, 2.46, 2.43, 1.97, 2.39, 5.28, 3.22, 2.9],
  'GPT-4o': [10.2112676, 15.8450704, 19.7183099, 17.9577465, 12.3239437, 8.52, 12.32, 10.42, 16.06, 15.42, 10.14, 13.87, 12.49],
  'Gemini-1.5-pro': [9.1549296, 8.8028169, 7.3943662, 6.3380282, 9.5070423, 7.82, 7.39, 7.61, 5.28, 4.51, 8.24, 6.01, 6.65],
  'Gemini-2.0-flash': [5.6338028, 5.2816901, 5.6338028, 6.6901408, 8.8028169, 3.24, 3.59, 3.42, 3.52, 3.45, 7.75, 4.91, 4.31],
}));
const normalize = (model: string) => model.replace(/^Gemini[ -]([\d.]+)[ -]/, 'Gemini-$1-');
function read(csv: string, cols: string[]) {
  const expected = [...fields.slice(0, 4), ...cols, ...fields.slice(4)];
  if (csv.split(/\r?\n/, 1)[0] !== expected.join(',')) throw new Error('ProjectEval: columns changed');
  const rows = new Map<string, Record<string, string>>();
  for (const r of parseCsv(csv)) {
    if (['ProjectEvalPlus', 'ProjectEvalM'].includes(r['Report By'])) continue;
    if (r['Report By'] !== 'ProjectEval' || fields.some(k => !r[k].trim()) || r.Modality !== 'Text') {
      throw new Error('ProjectEval: unknown release or incomplete run');
    }
    r.Model = normalize(r.Model);
    const key = JSON.stringify(fields.map(k => r[k]));
    if (rows.has(key)) throw new Error('ProjectEval: duplicate run');
    rows.set(key, r);
  }
  return rows;
}
const percent = (value: string) => Number((100 * decimal(value, 1)).toFixed(9));
function checkMean(values: number[], mean: number) {
  if (Math.abs(values.reduce((a, b) => a + b, 0) / values.length - mean) > 0.0001) {
    throw new Error('ProjectEval: inconsistent level averages');
  }
}
const board: Leaderboard = {
  benchmark: 'projecteval', url, feed, parts, stats, costPer: 'run',
  terms: 'The authors publish the execution and objective CSVs openly alongside instructions for submitting results.',
  headline: 'All Avg. is the average execution pass rate over two cascade and three direct levels. Table 7 identifies Gemini 2.0 Pro as Pass@1 only. The paper gives GPT-4o’s full Pass@5 cost.',
  aliases: { 'Phi-4-14B': 'phi-4', 'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024' },
  async fetch() {
    const exec = read(await fetchText(feed), execution);
    const obj = read(await fetchText(url + 'objective.csv'), objective);
    if (exec.size !== obj.size) throw new Error('ProjectEval: missing companion table rows');
    const rows: LeaderboardRow[] = [];
    for (const [key, r] of exec) {
      const extra = obj.get(key);
      if (!extra) throw new Error('ProjectEval: missing matching objective row');
      // The board fills All-Avg even for a single reported level. Tables 4 and 7
      // show these four entries with no overall result.
      if (levels.some(k => r[k] === '-')) {
        if (!['StarCoder2-7B', 'CodeGemma', 'CodeLlama', 'OpenHands(GPT-4o)*'].includes(r.Model) ||
            levels.filter(k => r[k] !== '-').length !== 1) throw new Error('ProjectEval: unexpected partial run');
        continue;
      }
      const single = r.Model === 'Gemini-2.0-pro*';
      if ((!single && r.Model.endsWith('*')) || !['Open-Source', 'API'].includes(r.Source) || r['Output Format'] !== 'JSON') {
        throw new Error('ProjectEval: unknown run protocol');
      }
      const values = execution.map(k => percent(r[k]));
      const [c1, c2, ca, d1, d2, d3, da, score] = values;
      checkMean([c1, c2], ca);
      checkMean([d1, d2, d3], da);
      checkMean([c1, c2, d1, d2, d3], score);
      const metrics: Record<string, number> = Object.fromEntries(Object.keys(parts).map((k, i) => [k, values[i]]));
      for (const column of objective) {
        const [level, suffix] = [column.slice(0, column.lastIndexOf('-')), column.split('-').at(-1)!];
        metrics[keys[levels.indexOf(level)] + suffixes.get(suffix)!] = percent(extra[column]);
      }
      const date = r['Report Date'].split('/').map(v => v.padStart(2, '0')).join('-');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error('ProjectEval: invalid report date');
      }
      const model = guardFrontierSnapshot(r.Model.replace(/\*$/, ''), r.Model === 'Mistral-7B-v0.3');
      // The paper labels the original GPT and Gemini runs closed source.
      // API alone does not establish the status of any new contributor's weights.
      const open = r.Source === 'Open-Source' ? true : /^(?:GPT-|Gemini-)/.test(r.Model) ? false : undefined;
      const row: LeaderboardRow = { model, score, metrics, date, submitter: r['Report By'],
        setting: (single ? 'Pass@1' : 'Pass@5') + ', text, JSON', open };
      const ref = paper.get(r.Model);
      if (ref && date === '2025-02-15' && values.every((v, i) => Math.abs(ref[i + 5] - v) <= 0.005001)) {
        passKeys.forEach((k, i) => { metrics[k] = ref[i]; });
        if (r.Model === 'GPT-3.5-turbo') row.model = 'gpt-3.5-turbo-0125';
        if (r.Model === 'GPT-4o') {
          row.cost = 28.02;
          metrics.costPerRound = 5.60;
        }
      }
      rows.push(row);
    }
    return checkedRows(rows, 15, 'ProjectEval');
  },
};
export default board;
