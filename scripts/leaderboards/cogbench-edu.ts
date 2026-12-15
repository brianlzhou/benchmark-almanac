import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw
    .replace(/^GPT-OoS-20B$/i, 'gpt-oss-20b')
    .replace(/^Glm-/i, 'GLM-');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'cogbench-edu',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1068/',
  feed: 'https://aclanthology.org/2026.findings-acl.1068.pdf',
  terms: 'Main evaluation table from the CogBench-Edu paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Grade-constrained problem-solving accuracy (0 to 1 scale) on educational math tasks.',
  stats: {
    unconstrainedAcc: { name: 'Unconstrained Accuracy', unit: 'score' },
    knowledgeConstrainedAcc: { name: 'Knowledge-Constrained Accuracy', unit: 'score' },
    gradeCa: { name: 'Grade-Constrained Cognitive Alignment', unit: 'score' },
    gradeKc: { name: 'Grade-Constrained Knowledge Compliance', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Unconstrained\s+Grade-Constrained\s+Knowledge-Constrained/, /Table \d+:/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[3],
      metrics: {
        unconstrainedAcc: r.nums[0],
        knowledgeConstrainedAcc: r.nums[7],
        gradeCa: r.nums[4],
        gradeKc: r.nums[5],
      },
    }));
  },
};

export default board;
