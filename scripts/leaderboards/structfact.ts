import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'structfact',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.391/',
  feed: 'https://aclanthology.org/2025.findings-acl.391.pdf',
  terms: 'Table 1 from the StructFact paper in Findings of ACL 2025 (CC BY 4.0).',
  headline: 'Overall accuracy averaged across zero-shot and few-shot prompting settings.',
  stats: {
    overallF1: { name: 'Overall F1', unit: '%' },
    zeroShotAcc: { name: 'Zero-shot w/o CoT Accuracy', unit: '%' },
    fewShotCotAcc: { name: 'Few-shot w/ CoT Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Zero-shot w\/o CoT\s+Zero-shot w\/ CoT\s+Few-shot w\/o CoT\s+Few-shot w\/ CoT\s+Overall/, /Table 1:\s*Performance of 10 LLMs/, 7000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label.replace(/^LLaMA-3-8B$/i, 'LLaMA-3-8B-Base').replace(/^Gemma-2-9B$/i, 'Gemma-2-9B-Base')),
      score: r.nums[8],
      metrics: {
        overallF1: r.nums[9],
        zeroShotAcc: r.nums[0],
        fewShotCotAcc: r.nums[6],
      },
    }));
  },
};

export default board;
