// Leaderboard, Overall.
// Reviewed README SHA-256 3d7d5678990bfc244084807ddcb9bd37fa28b0c92b6f7a4cace54aa757332298.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = "https://raw.githubusercontent.com/zhengyt058/MatMicroBench/HEAD/README.md";
const expected = "3d7d5678990bfc244084807ddcb9bd37fa28b0c92b6f7a4cace54aa757332298";
const positions = [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64];

async function read(): Promise<LeaderboardRow[]> {
  const bytes = await fetchBytes(feed, { redirect: 'error' }, 1);
  // Changes to labels, scope or supporting columns need review before we replace a score.
  if (createHash('sha256').update(new Uint8Array(bytes)).digest('hex') !== expected) {
    throw new Error('Review changed project table before refreshing scores');
  }
  const lines = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split(/\r?\n/);
  return positions.map(n => {
    const cells = lines[n - 1].trim().split('|').slice(1, -1).map(v => v.replaceAll('**', '').trim());
    const score = Number(cells[3]), cost = Number(cells[9]);
    if (cells.length !== 11 || !cells[1] || !Number.isFinite(score) || !Number.isFinite(cost)) throw new Error('Invalid microscopy score');
    return { model: cells[1], score, cost, harness: 'Terminus-2', preserveSourceNumbers: true };
  });
}

const board: Leaderboard = {
  benchmark: "matmicrobench",
  url: "https://github.com/zhengyt058/MatMicroBench",
  feed,
  terms: "The benchmark authors publish aggregate scores in their public GitHub README.",
  reference: ["Terminus-2"],
  fetch: read,
};
export default board;
