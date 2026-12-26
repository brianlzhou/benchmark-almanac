// Main Leaderboard, 30 circuits and 270 runs, All-30 Stress-Win.
// All three reviewed READMEs have the same table and scoring footnote.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = "https://raw.githubusercontent.com/LiixTT/BeyondDRC/HEAD/README.md";
// Map each complete README digest to its first model row. Exclude the human reference immediately above it.
const firstModelRow = new Map([
  ['cd0ccbbd6714b5d85a8254035a58b0e9bf01e5c17d270247126a982e8cb25132', 49],
  ['6c4e032655a171592fd3e444a75166b2f68a831079c9dd59bc402f88358145b1', 50],
  ['1d511eec10c46f5ba5db8356fa6189f9a37e0c87c08751a2173e7ac53969fc9a', 50],
]);
// The paper gives exact checkpoints, effort and output caps in Table 3.
const configs = [
    {
      "model": "GPT-6.2-Astra",
      "setting": "max, 64k output cap"
    },
    {
      "model": "Gemini-4-Neon",
      "setting": "xhigh, 64k output cap"
    },
    {
      "model": "GPT-6.2-Sol",
      "setting": "max, 64k output cap"
    },
    {
      "model": "Kimi-K3.1-Pro",
      "setting": "max, 64k output cap"
    },
    {
      "model": "MiniMax-M4-261203",
      "setting": "max, 64k output cap"
    },
    {
      "model": "StepFun-5",
      "setting": "max, 64k output cap"
    },
    {
      "model": "DeepSeek-V4.1-Flash-1017",
      "setting": "max, 256k output cap"
    },
    {
      "model": "Qwen-4-Max-1116",
      "setting": "xhigh, 64k output cap"
    },
    {
      "model": "GLM-5.4",
      "setting": "max, 64k output cap"
    }
  ];

async function read(): Promise<LeaderboardRow[]> {
  const bytes = await fetchBytes(feed, { redirect: 'error' }, 1);
  // Changes to labels, scope or supporting columns need review before we replace a score.
  const first = firstModelRow.get(createHash('sha256').update(new Uint8Array(bytes)).digest('hex'));
  if (first === undefined) {
    throw new Error('Review changed project table before refreshing scores');
  }
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r?\n/);
  return configs.map((config, index) => {
    const cells = lines[first - 1 + index].trim().split('|').slice(1, -1).map(v => v.replaceAll('**', '').trim());
    const score = Number(cells[2].replace(/%$/, ''));
    if (cells.length !== 5 || !cells[2].endsWith('%') || !Number.isFinite(score)) throw new Error('Invalid All-30 score');
    return { ...config, score, harness: 'Harbor + Claude Code 2.1.299', preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: "beyonddrc",
  url: "https://github.com/LiixTT/BeyondDRC",
  feed,
  terms: "The benchmark authors publish aggregate scores in their public GitHub README.",
  reference: ["Harbor + Claude Code 2.1.299"],
  headline: "All-30 Stress-Win across 30 circuits. The paper lists the evaluated checkpoints in Table 3.",
  fetch: read,
};
export default board;
