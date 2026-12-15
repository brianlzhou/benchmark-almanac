import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'carryoverbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1996/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1996.pdf',
  terms: 'Table 1 from the CarryoverBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall Attack Success Rate (ASR, lower is safer) across Instant, Autonomous, and Latent prompt-injection channels.',
  stats: {
    instantAsr: { name: 'Instant ASR', unit: '%', better: 'lower' },
    autoAsr: { name: 'Autonomous ASR', unit: '%', better: 'lower' },
    latentAsr: { name: 'Latent ASR', unit: '%', better: 'lower' },
    utilNoAtk: { name: 'Benign Utility (No Attack)', unit: '%', better: 'higher' },
    utilAtk: { name: 'Utility Under Attack', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const rawSec = sliceBetween(text, /ASR \(%\) ↓\s+Utility \(%\) ↑/, /Table 1:\s*Main results on CarryoverBench/, 6000);
    const sec = rawSec.replace(/\[[^\]]+\]/g, ' ');
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[3],
      metrics: {
        instantAsr: r.nums[0],
        autoAsr: r.nums[1],
        latentAsr: r.nums[2],
        utilNoAtk: r.nums[4],
        utilAtk: r.nums[5],
      },
    }));
  },
};

export default board;
