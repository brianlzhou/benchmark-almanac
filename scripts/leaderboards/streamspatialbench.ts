import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'streamspatialbench',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/4131',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/4616.pdf',
  terms: 'Table 3 (full benchmark evaluations) from the StreamSpatialBench paper in ECCV 2026.',
  headline: 'Overall average accuracy across present, future, and historical streaming 3D spatial questions.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Uniformly Sampled, fps=2/, /Table 3:\s*Evaluation results for MLLMs/, 9000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s+(–|-|\d+(?:\.\d+)?B)\s+((?:\d+(?:\.\d+)?\s+){10}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name) || /^Ours$/i.test(name)) continue;
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      rows.push({
        model: guardSnapshot(name),
        score: nums[0],
      });
    }
    return rows;
  },
};

export default board;
