import { createHash } from 'node:crypto';
import { tables } from '../lib/html.ts';
import { fetchBytes, fetchText } from '../lib/util.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const site = 'https://woven-ai.github.io/';
const digest = '31db9fb100d2f69d8e971e4e557562e23fd67f7fc9de8c3d372c089ded7482b7';
// Only the percentages printed beside model names in the legend. No curve interpolation.
const legend = new Map([
  ['Human', 92.3], ['GPT-5.4', 65.8], ['Intern-S1-Pro', 63.2], ['Qwen2.5-VL-72B', 58.9],
  ['Qwen3-VL-235B', 58.5], ['GPT-5.2', 58.0], ['Qwen-VL-Max', 55.6], ['Qwen3.5-397B', 55.4], ['Seed-2.0-Mini', 54.3],
]);
const keys = ['Exo', 'Perc', 'Insp', 'Navi', 'Mani', 'Fwd', 'Inv', 'Rmv', 'Sub', 'Otm', 'Cue', 'Ord', 'Adj', 'Geo', 'App'];
const names = [
  'Passive physical events', 'Camera motion', 'Object inspection', 'Navigation', 'Object manipulation',
  'Forward dynamics', 'Inverse dynamics', 'Counterfactual removal', 'Counterfactual substitution',
  'Outcome prediction', 'Cued prediction', 'Temporal ordering', 'Temporal adjacency',
  'Geometric perturbation', 'Appearance perturbation',
];
const parts: Record<string, BoardPart> = {};
keys.forEach((key, i) => {
  parts[key] = { name: names[i], group: i < 5 ? 'Action type' : i < 13 ? 'Reasoning type' : 'Perturbation' };
});
const board: Leaderboard = {
  benchmark: 'woven',
  url: site + '#deficit',
  feed: site,
  static: 'paper',
  terms: 'Public WOVEN results from the authors’ project page and its accompanying figure.',
  headline: 'The authors report in-distribution accuracy. Four models have a detailed table. The figure labels five additional overall scores.',
  parts,
  async fetch() {
    const html = await fetchText(site, {}, 1);
    if (!html.includes('In-distribution accuracy (%)') || !html.includes('src="figures/assess.png"')) throw new Error('WOVEN protocol changed');
    const candidates = tables(html).filter(t => t[0]?.map(c => c.text).join('|') === '|Action type|Reasoning type|Perturbation');
    if (candidates.length !== 1) throw new Error('Missing or ambiguous WOVEN results');
    const [groups, header, ...body] = candidates[0];
    if (groups.map(c => c.attrs.colspan).join() !== '2,5,8,2' ||
        header.map(c => c.text).join('|') !== ['Accuracy (%)', 'Overall', ...keys].join('|') ||
        keys.some((_, i) => header[i + 2].attrs.title !== names[i])) throw new Error('WOVEN column definitions changed');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of body) {
      const [model, ...fields] = cells.map(c => c.text);
      if (fields.length !== 16 || !model || seen.has(model)) throw new Error('Invalid WOVEN row');
      seen.add(model);
      const [score, ...values] = fields.map(v => {
        if (!/^\d+(?:\.\d+)?$/.test(v) || Number(v) > 100) throw new Error('Invalid WOVEN accuracy');
        return Number(v);
      });
      if (legend.has(model) && legend.get(model) !== score) throw new Error('WOVEN legend disagrees with table');
      if (model !== 'Human') rows.push({ model, score, metrics: Object.fromEntries(keys.map((k, i) => [k, values[i]])) });
    }
    if (!['Human', 'GPT-5.4', 'Intern-S1-Pro', 'Qwen2.5-VL-72B', 'Gemma-4-31B'].every(m => seen.has(m))) {
      throw new Error('Missing WOVEN reference or model');
    }
    const figure = await fetchBytes(site + 'figures/assess.png', {}, 1);
    if (createHash('sha256').update(new Uint8Array(figure)).digest('hex') !== digest) throw new Error('Recheck WOVEN figure before using its legend');
    for (const [model, score] of legend) if (!seen.has(model)) rows.push({ model, score });
    return rows;
  },
};
export default board;
