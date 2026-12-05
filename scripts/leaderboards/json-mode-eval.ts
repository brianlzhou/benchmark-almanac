import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
const feed = 'https://huggingface.co/NousResearch/Hermes-2-Pro-Mistral-7B/raw/main/README.md';
export default {
  benchmark: 'json-mode-eval', url: 'https://huggingface.co/NousResearch/Hermes-2-Pro-Mistral-7B#function-calling-evaluations', feed, static: 'paper',
  terms: 'Nous Research publishes this evaluation result in its public model card.',
  async fetch() {
    const card = await fetchText(feed);
    if (!card.includes('https://huggingface.co/datasets/NousResearch/json-mode-eval')) throw new Error('Model card no longer identifies json-mode-eval');
    const score = card.match(/^## JSON Mode Accuracy:\s*(\d+(?:\.\d+)?)%/m);
    if (!score) throw new Error('JSON mode evaluation heading missing');
    return [{ model: 'Hermes-2-Pro-Mistral-7B', score: Number(score[1]) }];
  },
} satisfies Leaderboard;
