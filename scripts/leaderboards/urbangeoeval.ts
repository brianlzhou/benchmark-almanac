import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'urbangeoeval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1867/',
  feed: 'https://aclanthology.org/2026.acl-long.1867.pdf',
  terms: 'Table 4 from the UrbanGeoEval paper in ACL 2026 (CC BY 4.0).',
  headline: 'Overall accuracy across the six Knowledge Module dimensions averaged across 18 cities.',
  stats: {
    node: { name: 'Node', unit: '%' },
    area: { name: 'Area', unit: '%' },
    road: { name: 'Road', unit: '%' },
    type: { name: 'Type', unit: '%' },
    func: { name: 'Function', unit: '%' },
    surroundings: { name: 'Surroundings', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Node\s+Area\s+Road\s+Type\s+Function\s+Surroundings\s+Overall/, /Table 4:/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[6],
      metrics: {
        node: r.nums[0],
        area: r.nums[1],
        road: r.nums[2],
        type: r.nums[3],
        func: r.nums[4],
        surroundings: r.nums[5],
      },
    }));
  },
};

export default board;
