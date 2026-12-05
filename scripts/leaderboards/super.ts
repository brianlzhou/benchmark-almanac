// SUPER (arXiv:2409.07440, EMNLP 2024 Outstanding Paper): Evaluating Agents on Setting Up and Executing Tasks
// from Research Repositories. Reads the official JSON leaderboard from AllenAI's Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/allenai/super_leaderboard';
const FEED = 'https://huggingface.co/spaces/allenai/super_leaderboard/raw/main/ZeroEval-main/result_dirs/leaderboard.json';

interface SuperEntry {
  Agent?: string;
  'Base model'?: string;
  'Expert (Accuracy)'?: string | number;
  'Expert (Landmarks)'?: string | number;
  'Masked (Accuracy)'?: string | number;
  'Masked (Landmarks)'?: string | number;
}

const board: Leaderboard = {
  benchmark: 'super',
  url: PAGE,
  feed: FEED,
  terms: 'Official SUPER leaderboard JSON published by Allen Institute for AI on Hugging Face Spaces.',
  reference: ['SWE-Agent', 'React', 'React-Super'],
  harnesses: 'model',
  aliases: {
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
  },
  parts: {
    maskedAccuracy: { name: 'Masked (Accuracy)', unit: '%', better: 'higher' },
  },
  stats: {
    expertLandmarks: { name: 'Expert (Landmarks)', unit: '%', better: 'higher' },
    maskedLandmarks: { name: 'Masked (Landmarks)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<SuperEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const d of data) {
      const model = d['Base model']?.trim();
      const harness = d.Agent?.trim();
      const score = Number(d['Expert (Accuracy)']);
      if (!model || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      const expL = Number(d['Expert (Landmarks)']);
      const mAcc = Number(d['Masked (Accuracy)']);
      const mL = Number(d['Masked (Landmarks)']);
      if (Number.isFinite(expL)) metrics.expertLandmarks = expL;
      if (Number.isFinite(mAcc)) metrics.maskedAccuracy = mAcc;
      if (Number.isFinite(mL)) metrics.maskedLandmarks = mL;

      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score,
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`SUPER parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
