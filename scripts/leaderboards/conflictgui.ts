import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'conflictgui',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1028/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1028.pdf',
  terms: 'Table 2 (Vanilla setting) from the ConflictGUI paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall task success rate (SR) across feasible and conflict-containing GUI instructions.',
  stats: {
    feasibleSr: { name: 'Feasible SR', unit: '%' },
    internalConflictSr: { name: 'Instruction-Internal Conflict SR', unit: '%' },
    guiConflictSr: { name: 'Instruction-GUI Context Conflict SR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /^\s*Vanilla\s*$/m, /\+\s*Feasibility Prompt/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 6 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[5],
      metrics: {
        feasibleSr: r.nums[0],
        internalConflictSr: r.nums[1],
        guiConflictSr: r.nums[3],
      },
    }));
  },
};

export default board;
