import { createHash } from 'node:crypto';
import { fetchBytes, fetchText } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

const site = 'https://prometheus-eval.github.io/prometheus-vision/';
const figure = site + 'assets/img/instructionfollowing_results.png';
const digest = 'dc865b2a1f67cde81d779153e516b09b484e19005ad291918e29f92802a32e29';
// Table 4, Perception-Bench columns only. The final GPT-4V row measures the reference's self-consistency.
const values: [string, number, number, number][] = [
  ['LLaVA-RLHF 7B', .415, .337, .374],
  ['LLaVA-RLHF 13B', .335, .162, .174],
  ['LLaVA-1.5 7B', .602, .383, .419],
  ['LLaVA-1.5 13B', .505, .254, .270],
  ['ShareGPT4V 7B', .474, .338, .378],
  ['Fuyu 8B', .011, -2.15e-4, 4.29e-6],
  ['GPT-3.5-Turbo-0613', .563, .379, .417],
  ['Prometheus 7B', .723, .491, .534],
  ['Prometheus 13B', .705, .468, .513],
  ['GPT-4-0613', .808, .626, .661],
  ['Prometheus-Vision 7B', .700, .471, .502],
  ['Prometheus-Vision 13B', .832, .655, .690],
];
const board: Leaderboard = {
  benchmark: 'perception-bench-kaist',
  url: site + '#simulating-gpt-4v',
  feed: site,
  static: 'paper',
  aliases: { 'LLaVA-1.5 7B': 'llava-v1-5-7b' },
  terms: 'The authors publish Table 4 of the Prometheus-Vision paper on the project site and in ACL Findings 2024.',
  headline: 'Pearson correlation measures agreement with GPT-4V grades on Perception-Bench. The authors also report Kendall and Spearman rank correlations.',
  stats: {
    kendall: { name: 'Kendall’s tau', unit: 'score', better: 'higher' },
    spearman: { name: 'Spearman correlation', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(site, {}, 1);
    if (!page.includes('id="simulating-gpt-4v"') || !page.includes('src="/prometheus-vision/assets/img/instructionfollowing_results.png"') ||
        !page.includes('Perception-Bench') || !page.includes('2401.06591')) throw new Error('Perception-Bench attribution changed');
    const image = new Uint8Array(await fetchBytes(figure, {}, 1));
    if (createHash('sha256').update(image).digest('hex') !== digest) throw new Error('Recheck Perception-Bench Table 4 before importing it');
    return values.map(([model, score, kendall, spearman]) => ({ model, score, metrics: { kendall, spearman } }));
  },
};
export default board;
