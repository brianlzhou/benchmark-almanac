// ORQA Table 2 is a raster image in the authors' AAAI 2025 repository.
// Each column is a prompting protocol on the same 1,468-question test.
// Table 3 is a separate analysis of trigger prompts for one model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/nl4opt/ORQA/HEAD/img/table_2.PNG';
const settings = ['Standard, 0-shot','Standard, 1-shot','Standard, 3-shot','CoT, 0-shot','CoT, 1-shot'];
type Cell = number | null;
const table: [string, Cell, Cell, Cell, Cell, Cell][] = [
  ['Llama3.1-8B-I',     0.588, 0.615, 0.618, 0.563, 0.324],
  ['Llama3.1-70B-I',    0.702, 0.721, 0.735, 0.689, 0.292],
  ['Llama3.1-405B-I',   0.723, 0.753, 0.772, 0.695, 0.360],
  ['Llama3-8B-I',       0.535, 0.573, 0.592, 0.530, 0.364],
  ['Llama3-70B-I',      0.676, 0.716, 0.710, 0.671, 0.448],
  ['Llama2-7B-Chat',    0.368, 0.375, 0.403, 0.368, 0.282],
  ['Llama2-13B-Chat',   0.409, 0.437, 0.454, 0.432, 0.313],
  ['Llama2-70B-Chat',   0.526, 0.552, 0.589, 0.518, 0.372],
  ['FLAN-T5-XXL-11B',   0.503, null,  null,  0.457, null ],
  ['Falcon-7B-I',       0.245, 0.246, 0.245, 0.242, 0.243],
  ['DeepSeek-M-7B-I',   0.478, 0.552, 0.559, 0.379, 0.514],
  ['NuminaMath-7B',     0.250, 0.484, 0.525, null,  0.290],
  ['Mistral-7B-I-v0.1', 0.467, 0.475, 0.483, 0.460, 0.407],
  ['Mistral-7B-I-v0.3', 0.523, 0.555, 0.555, 0.539, 0.543],
  ['Mixtral-8x7B-I-v0.1',0.588,0.606, 0.612, 0.565, 0.565],
];
// The public model registry in src/final_inference_utils.py lines 9–30
// disambiguates the four models with no exact catalog match.
const unlisted: Record<string,string> = {
  'Llama3.1-405B-I':'Meta-Llama-3.1-405B-Instruct',
  'Falcon-7B-I':'falcon-7b-instruct',
  'NuminaMath-7B':'NuminaMath-7B-TIR',
  'Mistral-7B-I-v0.3':'Mistral-7B-Instruct-v0.3',
};
const board: Leaderboard = {
  benchmark: 'orqa-operations-research', feed, static: 'paper',
  url: 'https://github.com/nl4opt/ORQA/blob/HEAD/img/table_2.PNG',
  terms: 'The ORQA authors publish the test accuracy table as a PNG in their public repository.',
  headline: 'Multiple-choice accuracy on 1,468 ORQA test questions. Each row gives one standard or chain-of-thought prompting configuration.',
  // The official src/cot_0-shot.sh and standard_3-shot.sh expand I to
  // Instruct and DeepSeek-M to DeepSeekMath. Retain unlisted variants.
  aliases: {
    'Llama3.1-8B-I':'llama-3-1-8b',
    'Llama3.1-70B-I':'llama-3-1-70b-instruct',
    'Llama3-8B-I':'llama-3-8b',
    'Llama3-70B-I':'llama-3-70b',
    'FLAN-T5-XXL-11B':'flan-t5-xxl',
    'DeepSeek-M-7B-I':'deepseek-math-7b-instruct',
    'Mistral-7B-I-v0.1':'mistral-7b-instruct-v0-1',
    'Mixtral-8x7B-I-v0.1':'mixtral-8x7b-instruct-v0-1',
  },
  async fetch() {
    const hash = createHash('sha256').update(new Uint8Array(await fetchBytes(feed))).digest('hex');
    if (hash !== '90c2cedff92c870a0a9ceb0e2f14d2c54eccb60c5e5568b2a845913e6972f7b6') {
      throw new Error('Review changed ORQA Table 2');
    }
    const rows: LeaderboardRow[] = [];
    for (const [model,...values] of table) {
      values.forEach((x,i) => {
        if (x !== null) rows.push({model:unlisted[model] ?? model, score: Math.round(x * 1000) / 10, setting:settings[i]});
      });
    }
    return rows;
  },
};
export default board;
