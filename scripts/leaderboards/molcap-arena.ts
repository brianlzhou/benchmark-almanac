// The authors explicitly disavow the generated Markdown table and refer readers to
// leaderboard_table.csv instead. Read only that file, including the full-precision rating.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/Genentech/molcap-arena/HEAD/leaderboard_table.csv';
const header = 'model,lower,rating,upper,error_y,error_y_minus,rating_rounded,ROC-AUC,Loss,Avg. Error,Average Precision,Pearson R,Spearman R,R^2,MSE,MAE';

// Only split recurring source labels. Llama3-8B-MolCap-0 and the named specialty models
// remain distinct, including MolT5_LPM24 and MolT5.
const variant = /^(GPT-4o|Gemma2-(?:9|27)B|Llama3-(?:8|70)B|Llama3\.1-(?:8|70|405)B|MistralNeMo-12B)-((?:Frags-)?(?:Generic|Chem|Bio|Drug|Quant))$/;
const standalone = [
  'BioT5_plus', 'BioT5', 'LlaSMol', 'TextChemT5', 'MolT5', 'Llama3-8B-MolCap-0',
  'ChemDFM', '3D-MoLM', 'ChemLLM', 'MolInstructions_molecule', 'MolT5_LPM24',
];

function value(cell: string): number {
  if (!/^-?\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(Number(cell))) throw new Error('Missing or invalid MolCap-Arena number');
  return Number(cell);
}

const board: Leaderboard = {
  benchmark: 'molcap-arena',
  url: 'https://github.com/Genentech/molcap-arena/blob/HEAD/leaderboard_table.csv',
  feed,
  terms: 'The authors publish the official MolCap-Arena leaderboard CSV in the public Genentech repository.',
  headline: 'The rating summarizes head-to-head comparisons. Each named variant has its own rating and uncertainty interval.',
  stats: {
    upperError: { name: 'Upper error bar', unit: 'rating', note: 'Distance from the rating to the upper bound.' },
    lowerError: { name: 'Lower error bar', unit: 'rating', note: 'Distance from the rating to the lower bound.' },
    rocAuc: { name: 'ROC-AUC', unit: '%', better: 'higher' },
    loss: { name: 'Loss', unit: 'score', better: 'lower' },
    avgError: { name: 'Avg. Error', unit: 'score', better: 'lower' },
    averagePrecision: { name: 'Average Precision', unit: '%', better: 'higher' },
    pearsonR: { name: 'Pearson R', unit: 'score', better: 'higher' },
    spearmanR: { name: 'Spearman R', unit: 'score', better: 'higher' },
    r2: { name: 'R²', unit: 'score', better: 'higher' },
    mse: { name: 'MSE', unit: 'score', better: 'lower' },
    mae: { name: 'MAE', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const csv = await fetchText(feed);
    const lines = csv.trimEnd().split(/\r?\n/);
    if (lines[0] !== header || lines.length !== 88 || lines.some(line => line.split(',').length !== 16)) {
      throw new Error('Unexpected MolCap-Arena leaderboard schema or edition');
    }
    const records = parseCsv(csv);
    const labels = new Set(records.map(r => r.model));
    if (labels.size !== 87 || !labels.has('BlankCaption') || !labels.has('GNN') || standalone.some(name => !labels.has(name))) {
      throw new Error('Unexpected MolCap-Arena roster');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      // BlankCaption is a control. The GNN row has auxiliary statistics but no rating.
      if (r.model === 'BlankCaption') continue;
      if (r.model === 'GNN' && r.rating === '') continue;
      const low = value(r.lower);
      const score = value(r.rating);
      const high = value(r.upper);
      const upperError = value(r.error_y);
      const lowerError = value(r.error_y_minus);
      if (!(low < score && score < high) || Math.abs(high - score - upperError) > 1e-8 ||
          Math.abs(score - low - lowerError) > 1e-8 || Math.round(score * 100) / 100 !== value(r.rating_rounded)) {
        throw new Error('Inconsistent MolCap-Arena rating or interval');
      }
      const match = r.model.match(variant);
      if (match && ['GPT-4o', 'Llama3.1-405B'].includes(match[1]) && !match[2].endsWith('Generic')) {
        throw new Error('Unexpected MolCap-Arena setting');
      }
      const model = guardFrontierSnapshot(match?.[1] ?? r.model);
      const setting = match?.[2];
      const size = r.model.match(/-(\d+)B-/);
      const metrics = {
        upperError, lowerError, rocAuc: value(r['ROC-AUC']), loss: value(r.Loss), avgError: value(r['Avg. Error']),
        averagePrecision: value(r['Average Precision']), pearsonR: value(r['Pearson R']), spearmanR: value(r['Spearman R']),
        r2: value(r['R^2']), mse: value(r.MSE), mae: value(r.MAE),
      };
      if ([metrics.rocAuc, metrics.averagePrecision].some(v => v < 0 || v > 100) ||
          [metrics.pearsonR, metrics.spearmanR].some(v => Math.abs(v) > 1)) throw new Error('MolCap-Arena units changed');
      rows.push({ model, setting, params: size ? Number(size[1]) : undefined, score, low, high, metrics });
    }
    if (rows.length !== 85 || rows.filter(row => row.setting).length !== 74) throw new Error('Unexpected MolCap-Arena variants');
    return checkedRows(rows, 85, 'MolCap-Arena');
  },
};
export default board;
