// The source reports ReAct success rates across five observation settings (full, partial 3m, partial map 3m, partial 1.5m, partial map 1.5m) in Table 3. The headline is the unweighted mean across all five settings (converted to percent), computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'procworld',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.635/',
  feed: 'https://aclanthology.org/2025.emnlp-main.635.pdf',
  terms: 'Table 3 from the ProcWorld paper in EMNLP 2025 (CC BY 4.0).',
  headline: 'Mean ReAct task success rate across full and four partial-observability settings.',
  stats: {
    fullObs: { name: 'Full Observability Success Rate', unit: '%' },
    partial3m: { name: 'Partial (3m) Success Rate', unit: '%' },
    partialMap3m: { name: 'Partial (Map, 3m) Success Rate', unit: '%' },
    partial15m: { name: 'Partial (1.5m) Success Rate', unit: '%' },
    partialMap15m: { name: 'Partial (Map, 1.5m) Success Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /model_name\s+full\s+partial\(3m\)/, /Table 3:\s*React success rate/, 4000);
    const parsed = parsePdfRows(sec, { minNums: 5, maxNums: 5 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round(((r.nums[0] + r.nums[1] + r.nums[2] + r.nums[3] + r.nums[4]) / 5) * 100, 2),
      metrics: {
        fullObs: round(r.nums[0] * 100, 1),
        partial3m: round(r.nums[1] * 100, 1),
        partialMap3m: round(r.nums[2] * 100, 1),
        partial15m: round(r.nums[3] * 100, 1),
        partialMap15m: round(r.nums[4] * 100, 1),
      },
    }));
  },
};

export default board;
