import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw.replace(/\([^)]*\)/g, '')).replace(/^Claud-3\.5-sonnet$/i, 'Claude-3.5-Sonnet');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'essaybench-zh',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/41072',
  feed: 'https://ojs.aaai.org/index.php/AAAI/article/download/41072/45033',
  terms: 'Table 4 from the EssayBench-ZH paper in AAAI 2026.',
  headline: 'Overall Chinese essay writing score across argumentative, narrative, descriptive, and expository genres.',
  stats: {
    argOpen: { name: 'Argumentative (Open-Ended)', unit: 'score' },
    narOpen: { name: 'Narrative (Open-Ended)', unit: 'score' },
    descOpen: { name: 'Descriptive (Open-Ended)', unit: 'score' },
    expOpen: { name: 'Expository (Open-Ended)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Argumentative\s+Narrative\s+Descriptive\s+Expository/, /Table 4:\s*Benchmarking Results/, 9000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[0],
      metrics: {
        argOpen: r.nums[1],
        narOpen: r.nums[3],
        descOpen: r.nums[5],
        expOpen: r.nums[7],
      },
    }));
  },
};

export default board;
