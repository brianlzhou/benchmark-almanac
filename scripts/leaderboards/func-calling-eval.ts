import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
const feed = 'https://huggingface.co/NousResearch/Hermes-2-Pro-Mistral-7B/raw/main/README.md';
export default {
  benchmark: 'func-calling-eval', url: 'https://huggingface.co/NousResearch/Hermes-2-Pro-Mistral-7B#function-calling-evaluations', feed, static: 'paper',
  terms: 'Nous Research publishes this evaluation result in its public model card.',
  headline: 'The detailed Function Calling Accuracy heading reports 91%. The same card introduction says 90%. This import follows the detailed evaluation section.',
  async fetch() {
    const card = await fetchText(feed);
    if (!card.includes('https://huggingface.co/datasets/NousResearch/func-calling-eval')) throw new Error('Model card no longer identifies func-calling-eval');
    const score = card.match(/^## Function Calling Accuracy:\s*(\d+(?:\.\d+)?)%/m);
    if (!score) throw new Error('Function calling evaluation heading missing');
    return [{ model: 'Hermes-2-Pro-Mistral-7B', score: Number(score[1]) }];
  },
} satisfies Leaderboard;
