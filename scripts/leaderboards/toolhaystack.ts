import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'toolhaystack',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.1344/',
  feed: 'https://aclanthology.org/2025.findings-emnlp.1344.pdf',
  terms: 'Table 2 from the ToolHaystack paper in Findings of EMNLP 2025 (CC BY 4.0).',
  headline: 'Mean accuracy across Context Recall, Information Shift, and Missing Context scenarios.',
  stats: {
    baseBfcl: { name: 'Base BFCL Score', unit: '%' },
    recallSingle: { name: 'Context Recall (Single)', unit: '%' },
    recallMulti: { name: 'Context Recall (Multi)', unit: '%' },
    shiftExplicit: { name: 'Information Shift (Explicit)', unit: '%' },
    shiftImplicit: { name: 'Information Shift (Implicit)', unit: '%' },
    missingEasy: { name: 'Missing Context (Easy)', unit: '%' },
    missingHard: { name: 'Missing Context (Hard)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Context Recall \(%\)\s+Information Shift \(%\)/, /Table 2:\s*Main results/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[10],
      metrics: {
        baseBfcl: r.nums[9],
        recallSingle: r.nums[0],
        recallMulti: r.nums[1],
        shiftExplicit: r.nums[3],
        shiftImplicit: r.nums[4],
        missingEasy: r.nums[6],
        missingHard: r.nums[7],
      },
    }));
  },
};

export default board;
