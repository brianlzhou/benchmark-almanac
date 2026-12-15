import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const m = raw.match(/^(.+?)\s*\((\d{4}-\d{2}(?:-\d{2})?)\)$/);
  if (m) return m[1].trim() + '-' + m[2];
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'coninstruct',
  static: 'paper',
  url: 'https://ojs.aaai.org/index.php/AAAI/article/view/40356',
  feed: 'https://ojs.aaai.org/index.php/AAAI/article/download/40356/44317',
  terms: 'Table 2 from the ConInstruct paper in AAAI 2026.',
  headline: 'Average F1 score across intra-constraint and inter-constraint conflict detection subsets.',
  stats: {
    intraAvg: { name: 'Intra-Constraint Average F1', unit: '%' },
    interAvg: { name: 'Inter-Constraint Average F1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Models\s+CC\s+KK\s+PP\s+LL\s+FF\s+SS/, /Table 2:/, 10000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[11],
      metrics: {
        intraAvg: r.nums[9],
        interAvg: r.nums[10],
      },
    }));
  },
};

export default board;
