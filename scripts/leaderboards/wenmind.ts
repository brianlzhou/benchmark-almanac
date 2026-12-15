import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'wenmind',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97880',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/5c1019b5711474ae5627dc8580614e01-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 4 from the WenMind paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Overall WenMind score across Chinese classical literature and language arts domains and capabilities.',
  stats: {
    ancientProse: { name: 'Ancient Prose', unit: 'score' },
    ancientPoetry: { name: 'Ancient Poetry', unit: 'score' },
    literaryCulture: { name: 'Ancient Literary Culture', unit: 'score' },
    understanding: { name: 'Understanding', unit: 'score' },
    generation: { name: 'Generation', unit: 'score' },
    knowledge: { name: 'Knowledge', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+4:\s*Results of all evaluated models on different domains/, /Table\s+5:/, 6000);
    const parsed = parsePdfRows(sec, 7, 8);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.nums.length !== 7) continue;
      const name = cleanCell(r.label.replace(/\[[^\]]*\]/g, '').trim());
      if (!name || isRefRow(name)) continue;
      rows.push({
        model: guardSnapshot(name),
        score: r.nums[0],
        metrics: {
          ancientProse: r.nums[1],
          ancientPoetry: r.nums[2],
          literaryCulture: r.nums[3],
          understanding: r.nums[4],
          generation: r.nums[5],
          knowledge: r.nums[6],
        },
      });
    }
    return rows;
  },
};

export default board;
