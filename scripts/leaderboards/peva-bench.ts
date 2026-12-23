// Results for all 15 models, Accuracy.
// Reviewed README SHA-256 92deab9cd53f3a7ac62d8f5f333ae78404913702cd94875348f3b2c3b1dbd06c.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = "https://raw.githubusercontent.com/KINDY-Lab/PEVA-Bench/HEAD/README.md";
const expected = "92deab9cd53f3a7ac62d8f5f333ae78404913702cd94875348f3b2c3b1dbd06c";
const positions = [43, 44, 45, 46, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58];

async function read(): Promise<LeaderboardRow[]> {
  const bytes = await fetchBytes(feed, { redirect: 'error' }, 1);
  // Changes to labels, scope or supporting columns need review before we replace a score.
  if (createHash('sha256').update(new Uint8Array(bytes)).digest('hex') !== expected) {
    throw new Error('Review changed project table before refreshing scores');
  }
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r?\n/);
  return positions.map(n => {
    const cells = lines[n - 1].trim().split('|').slice(1, -1).map(v => v.replaceAll('**', '').trim());
    const score = Number(cells[1]);
    if (cells.length !== 5 || !cells[0] || !Number.isFinite(score)) throw new Error('Invalid decision accuracy');
    return { model: cells[0], score, preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: "peva-bench",
  url: "https://github.com/KINDY-Lab/PEVA-Bench",
  feed,
  terms: "The benchmark authors publish aggregate scores in their public GitHub README.",
  fetch: read,
};
export default board;
