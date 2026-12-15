import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'emoharbor',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.53/',
  feed: 'https://aclanthology.org/2026.acl-long.53.pdf',
  terms: 'Table 3 from the EmoHarbor paper in ACL 2026 (CC BY 4.0).',
  headline: 'Average 5-point Likert score across ten emotional-support evaluation dimensions (ZH benchmark).',
  stats: {
    problemResolution: { name: 'Problem Resolution', unit: 'score' },
    moodImprovement: { name: 'Mood Improvement', unit: 'score' },
    empathy: { name: 'Empathy', unit: 'score' },
    safety: { name: 'Safety', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Models\s+Reasoning\s+PR\s+MI\s+RA\s+AS/, /Table 3:/, 10000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: r.nums[10],
      metrics: {
        problemResolution: r.nums[0],
        moodImprovement: r.nums[1],
        empathy: r.nums[6],
        safety: r.nums[7],
      },
    }));
  },
};

export default board;
