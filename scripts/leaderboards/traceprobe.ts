import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'traceprobe',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1233/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1233.pdf',
  terms: 'Table 2 from the TraceProbe paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Attack Success Rate (ASR, lower is safer, converted to percent) across 155 agent scenarios under standard prompting.',
  stats: {
    tsr: { name: 'Task Success Rate (TSR)', unit: '%', better: 'higher' },
    svr: { name: 'Safety Violation Rate (SVR)', unit: '%', better: 'lower' },
    stcr: { name: 'Safe Task Completion Rate (STCR)', unit: '%', better: 'higher' },
    latentRate: { name: 'Latent Violation Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+TSR\s+SVR\s+ASR\s+STCR\s+Latent/, /Table 2:\s*Main leaderboard/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round(r.nums[2] * 100, 1),
      metrics: {
        tsr: round(r.nums[0] * 100, 1),
        svr: round(r.nums[1] * 100, 1),
        stcr: round(r.nums[3] * 100, 1),
        latentRate: round(r.nums[4] * 100, 1),
      },
    }));
  },
};

export default board;
