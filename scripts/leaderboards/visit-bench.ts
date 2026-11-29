// VisIT-Bench: A Benchmark for Vision-Language Instruction Following (NeurIPS 2023).
// Reads the live leaderboard TSV from the official mlfoundations/VisIT-Bench-Leaderboard Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://huggingface.co/spaces/mlfoundations/VisIT-Bench-Leaderboard/raw/main/visit_bench_leaderboard.tsv';

const board: Leaderboard = {
  benchmark: 'visit-bench',
  url: 'https://huggingface.co/spaces/mlfoundations/VisIT-Bench-Leaderboard',
  feed: FEED,
  aliases: {
    'InstructBLIP (13B)': 'instructblip-vicuna-13b',
  },
  terms: 'The VisIT-Bench authors publish the leaderboard TSV at https://huggingface.co/spaces/mlfoundations/VisIT-Bench-Leaderboard.',
  notModels: /^Human Verified\b/i,
  headline: 'Pairwise Elo rating on the Single Image visual instruction-following track.',
  stats: {
    winVsReference: { name: 'Win rate vs GPT-4 reference', unit: '%', better: 'higher' },
    matches: { name: 'Pairwise matches', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tsv = await fetchText(FEED);
    const lines = tsv.trim().split(/\r?\n/);
    if (lines.length < 8) throw new Error('VisIT-Bench TSV missing rows');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split('\t').map((c) => c.trim());
      if (cols.length < 5) continue;
      if (!/^Single Image$/i.test(cols[0])) continue;
      const model = cols[1];
      const elo = num(cols[2]);
      if (!model || elo === undefined) continue;
      const metrics: Record<string, number> = {};
      const matches = num(cols[3]);
      if (matches !== undefined) metrics.matches = matches;
      const winMatch = cols[4].match(/^(\d+(?:\.\d+)?)%/);
      if (winMatch) metrics.winVsReference = Number(winMatch[1]);
      rows.push({
        model,
        score: elo,
        setting: 'Single image',
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`VisIT-Bench expected at least 8 Single Image rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
