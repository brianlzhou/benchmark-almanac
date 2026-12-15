// The source prints Pass (%) for each of the three tasks alongside a 0 to 10 AVG score. To match the catalog percent unit, this importer uses the unweighted mean Pass Rate (%) across the three tasks as headline and preserves AVG score in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = cleanCell(raw.replace(/\([^)]*\)/g, ''))
    .replace(/^Intern-VL-3\.5-241B$/i, 'InternVL3.5-241B-A28B')
    .replace(/^Intern-VL-3\.5-30B$/i, 'InternVL3.5-30B-A3B')
    .replace(/^Qwen3-VL-235B$/i, 'Qwen3-VL-235B-A22B')
    .replace(/^Qwen3-VL-30B$/i, 'Qwen3-VL-30B-A3B')
    .replace(/^GLM-4\.5V-106B$/i, 'GLM-4.5V');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'realchart2code',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1945/',
  feed: 'https://aclanthology.org/2026.acl-long.1945.pdf',
  terms: 'Table 2 from the RealChart2Code paper in ACL 2026 (CC BY 4.0).',
  headline: 'Mean execution pass rate across Chart Replication, Chart Reproduction, and Chart Refinement.',
  stats: {
    avgScore: { name: 'Average Visual Score (0 to 10)', unit: 'score' },
    replicationPass: { name: 'Chart Replication Pass Rate', unit: '%' },
    reproductionPass: { name: 'Chart Reproduction Pass Rate', unit: '%' },
    refinementPass: { name: 'Chart Refinement Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Chart Replication\s+Chart Reproduction\s+Chart Refinement/, /Table 2:\s*Quantitative results on RealChart2Code/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: round((r.nums[0] + r.nums[2] + r.nums[4]) / 3, 2),
      metrics: {
        avgScore: r.nums[6],
        replicationPass: r.nums[0],
        reproductionPass: r.nums[2],
        refinementPass: r.nums[4],
      },
    }));
  },
};

export default board;
