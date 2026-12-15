// SurgBoardBench tests multimodal reasoning across four clinical stages of 60 surgical cases.
// A blinded grader scores answers against weighted criteria. Reads the official test leaderboard JSON.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/SeldingerMed/surgboardbench/main/results/leaderboard.json';

interface Entry {
  model: string;
  score: number;
  ci95?: [number, number];
  turns_without_final_answer?: number;
}

const board: Leaderboard = {
  benchmark: 'surgboardbench',
  url: 'https://github.com/SeldingerMed/surgboardbench',
  feed: FEED,
  terms: 'The SurgBoardBench repository uses the MIT License at https://github.com/SeldingerMed/surgboardbench/blob/main/LICENSE.',
  stats: {
    turnsWithoutFinalAnswer: {
      name: 'Turns without final answer',
      unit: 'count',
      better: 'lower',
      note: 'Number of test turns out of 240 where the model gave no final answer.',
    },
  },
  async fetch() {
    const data = await fetchJson<{ leaderboard: Entry[] }>(FEED);
    if (!Array.isArray(data?.leaderboard)) throw new Error('SurgBoardBench leaderboard array missing');
    const rows: LeaderboardRow[] = data.leaderboard.map((e) => ({
      model: e.model,
      score: e.score,
      ...(e.ci95 && e.ci95.length === 2 ? { low: e.ci95[0], high: e.ci95[1] } : {}),
      ...(typeof e.turns_without_final_answer === 'number'
        ? { metrics: { turnsWithoutFinalAnswer: e.turns_without_final_answer } }
        : {}),
    }));
    return checked(rows, 9);
  },
};

export default board;
