import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.replace(/^Qwen(2\.5|3)VL-/i, 'Qwen$1-VL-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'dunhuang-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.888/',
  feed: 'https://aclanthology.org/2026.findings-acl.888.pdf',
  terms: 'Table 2 from the Dunhuang-Bench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Average accuracy across visual perception, knowledge reasoning, and artistic appreciation.',
  stats: {
    visualPerception: { name: 'Task 1 Visual Perception', unit: '%' },
    knowledgeReasoning: { name: 'Task 2 Knowledge Reasoning', unit: '%' },
    artisticAppreciation: { name: 'Task 3 Artistic Appreciation', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Task 1 \(Visual Perception\)\s+Task 2 \(Knowledge Reasoning\)/, /Table 2:/, 12000);
    const parsed = parsePdfRows(sec, { minNums: 15, maxNums: 15 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[14],
      metrics: {
        visualPerception: r.nums[0],
        knowledgeReasoning: r.nums[5],
        artisticAppreciation: r.nums[10],
      },
    }));
  },
};

export default board;
