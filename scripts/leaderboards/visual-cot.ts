// Both panels of the Visual CoT results table. The last column gives the
// authors' Average, which we keep as printed instead of averaging rounded cells.
import type { Leaderboard } from './types.ts';
import { checkChart } from '../lib/boards/transcribed-github-chart.ts';

const feed = 'https://hao-shao.com/projects/static/images/viscot-results.png';
const digest = 'd749d1f24d28201a1fc70590cf62112fb35fa04d59e25212590263a87181e73d';
const parts = {
  docVqa: 'DocVQA', textCaps: 'TextCaps', textVqa: 'TextVQA', dude: 'DUDE', sroie: 'SROIE',
  infographicsVqa: 'InfographicsVQA', flickr30k: 'Flickr30k', visual7w: 'Visual7W', gqa: 'GQA',
  openImages: 'Open images', vsr: 'VSR', birds: 'Birds-200-2011',
};
const results = [
  // Model, input resolution, twelve datasets in table order, Average.
  ['LLaVA-1.5-7B',  336, 0.244, 0.597, 0.588, 0.290, 0.136, 0.400, 0.581, 0.575, 0.534, 0.412, 0.572, 0.530, 0.454],
  ['LLaVA-1.5-13B', 336, 0.268, 0.615, 0.617, 0.287, 0.164, 0.426, 0.620, 0.580, 0.571, 0.413, 0.590, 0.573, 0.478],
  ['SPHINX-13B',    224, 0.198, 0.551, 0.532, 0.000, 0.071, 0.352, 0.607, 0.558, 0.584, 0.467, 0.613, 0.505, 0.419],
  ['VisCoT-7B',     224, 0.355, 0.610, 0.719, 0.279, 0.341, 0.356, 0.671, 0.580, 0.616, 0.833, 0.682, 0.556, 0.550],
  ['VisCoT-7B',     336, 0.476, 0.675, 0.775, 0.386, 0.470, 0.324, 0.668, 0.558, 0.631, 0.822, 0.614, 0.559, 0.580],
] as const;

const board: Leaderboard = {
  benchmark: 'visual-cot',
  static: 'paper',
  aliases: { 'LLaVA-1.5-7B': 'llava-v1-5-7b' },
  url: 'https://hao-shao.com/projects/viscot.html',
  feed,
  terms: 'The Visual CoT authors publish the results table on their project site. Credit the authors.',
  headline: 'The table reports the average ChatGPT score across 12 datasets on a scale from 0 to 1.',
  parts,
  async fetch() {
    await checkChart(feed, digest);
    const keys = Object.keys(parts);
    return results.map(([model, resolution, ...values]) => ({
      model, setting: resolution + ' × ' + resolution, params: Number(model.match(/-(\d+)B$/)![1]),
      score: values[keys.length],
      metrics: Object.fromEntries(keys.map((key, i) => [key, values[i]])),
    }));
  },
};
export default board;
