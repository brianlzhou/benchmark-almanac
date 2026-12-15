// PECC evaluates code generation from narrative-embedded problem specifications by Pass@3 accuracy.
// Reads current_results.json from the MIT Hugging Face Space and computes the official four-split mean.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/PatrickHaller/pecc-leaderboard';
const FEED = 'https://huggingface.co/spaces/PatrickHaller/pecc-leaderboard/raw/main/current_results.json';

interface PeccEntry {
  Model: string;
  aoc_original: number;
  aoc_leet: number;
  euler_original: number;
  euler_story: number;
  instruction_only?: boolean;
  link?: string;
}

const board: Leaderboard = {
  benchmark: 'pecc-coding',
  url: URL,
  feed: FEED,
  terms: 'MIT Hugging Face Space published by Patrick Haller with robots.txt permitting raw file reads.',
  parts: {
    aocOriginal: { name: 'AOC Original', group: 'Split' },
    aocConcise: { name: 'AOC Concise', group: 'Split' },
    eulerOriginal: { name: 'Euler Original', group: 'Split' },
    eulerStory: { name: 'Euler Story', group: 'Split' },
  },
  aliases: {
    'claude-haiku': 'claude-3-haiku',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<PeccEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (!r.Model) continue;
      const vals = [r.aoc_original, r.aoc_leet, r.euler_original, r.euler_story];
      if (vals.some((v) => !Number.isFinite(v))) continue;
      const score = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      const setting = r.instruction_only === true ? 'instruction-only' : r.instruction_only === false ? 'chat' : undefined;
      rows.push({
        model: guardW4Snapshot(r.Model),
        score,
        ...(setting ? { setting } : {}),
        ...(r.link?.startsWith('http') ? { link: r.link } : {}),
        metrics: {
          aocOriginal: r.aoc_original,
          aocConcise: r.aoc_leet,
          eulerOriginal: r.euler_original,
          eulerStory: r.euler_story,
        },
      });
    }
    return verifyRows(rows, 8, 'PECC');
  },
};

export default board;
