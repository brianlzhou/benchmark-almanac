// LAB-Bench SeqQA on the AI for Science Benchmark Leaderboard (portal.science-aid.com).
// Reads the public leaderboard.json feed and scales lab_bench_seqqa accuracy to %.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface SciEntry {
  model?: string;
  scores?: Record<string, number | null>;
}

interface SciPayload {
  generated_at?: string;
  leaderboard?: SciEntry[];
}

const URL = 'https://portal.science-aid.com/benchmarks/leaderboard/';
const FEED = 'https://portal.science-aid.com/benchmarks/data/leaderboard.json';

const board: Leaderboard = {
  benchmark: 'lab-bench-seqqa',
  host: 'AI for Science Benchmark Leaderboard',
  url: URL,
  feed: `${FEED} (lab_bench_seqqa)`,
  terms: 'Public JSON feed published by the AI for Science Benchmark Leaderboard. The almanac credits and links the source.',
  headline: 'Accuracy (%) on LAB-Bench SeqQA from the AI for Science Benchmark Leaderboard.',
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<SciPayload>(FEED);
    if (!Array.isArray(data.leaderboard)) throw new Error('AI for Science leaderboard.json missing leaderboard array');
    const date = data.generated_at?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];

    const rows: LeaderboardRow[] = [];
    for (const r of data.leaderboard) {
      const acc = r.scores?.lab_bench_seqqa;
      if (!r.model || typeof acc !== 'number' || !Number.isFinite(acc)) continue;
      const model = r.model.includes('/') ? r.model.split('/').slice(1).join('/') : r.model;
      rows.push({
        model: model.trim(),
        score: acc * 100,
        ...(date ? { date } : {}),
      });
    }
    if (!rows.length) throw new Error('AI for Science leaderboard.json returned no lab_bench_seqqa rows');
    return rows;
  },
};
export default board;
