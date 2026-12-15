// Two passes over the printed labels in the final MegaGem-Bench chart. The whiskers have no numeric labels.
// The field and model variants are listed in MegagemBench/src/megagem/evals/model_mapping.py (BIBD_MODELS).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://djdumpling.github.io/public/megagem/megagembench.png';
const digest = '8b7c6e0c6991a688ad7e9c0af6183d4d39d09e039d52425c7e63a122e9953573';
const ratings: LeaderboardRow[] = [
  { model: 'MegaGem-4B-Distilled', score: 1275, params: 4, setting: 'Weights only, no analytic selector' },
  { model: 'Gemini 3.1 Pro', score: 1218, setting: 'Preview' },
  { model: 'Gemini 3 Flash', score: 1216, setting: 'Preview' },
  { model: 'MegaGem-4B-SFT', score: 1158, params: 4 },
  { model: 'Claude Sonnet 4.6', score: 1057 },
  { model: 'Claude Opus 4.8', score: 1054 },
  { model: 'GPT-5.5', score: 1047 },
  { model: 'GPT-4.1', score: 945 },
  { model: guardW4Snapshot('Gemini 2.5 Flash'), score: 922 },
  { model: 'Claude Haiku 4.5', score: 858 },
  { model: 'Grok-4.20', score: 852 },
  { model: 'Mistral Large 2512', score: 848 },
  { model: 'Qwen3-4B-instruct', score: 551, params: 4 },
];

const board: Leaderboard = {
  benchmark: 'megagem',
  url: 'https://djdumpling.github.io/2026/08/09/megagem.html#final-benchmark',
  feed,
  terms: 'The benchmark author publishes the final tournament chart on the project page.',
  headline: 'Elo-scaled Plackett–Luce rating from 624 three-player games, with 144 games per model.',
  fetch: () => checkedImageRows(feed, digest, ratings),
};
export default board;
