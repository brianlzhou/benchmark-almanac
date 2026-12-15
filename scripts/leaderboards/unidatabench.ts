import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1556.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2511.01625';

export default {
  benchmark: 'unidatabench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from UniDataBench (ACL 2026, Table 13), licensed under CC BY 4.0.`,
  harnesses: 'system',
  parts: {
    insight_easy: { name: 'Insight Easy (G-Eval)', unit: 'score', better: 'higher' },
    insight_medium: { name: 'Insight Medium (G-Eval)', unit: 'score', better: 'higher' },
    insight_hard: { name: 'Insight Hard (G-Eval)', unit: 'score', better: 'higher' },
    summary_avg: { name: 'Summary Avg (G-Eval)', unit: 'score', better: 'higher' },
  },
  headline:
    'Insight-level average G-Eval score (0 to 1 scale) across Easy, Medium, and Hard tasks using the ReActInsight agent across four LLM backbones from Appendix Table 13 of the UniDataBench paper (ACL 2026). Undated GPT-4o, GPT-4-Turbo, and GPT-3.5-Turbo checkpoints are guarded.',
  aliases: {
    'llama-4-scout': 'llama-4-scout',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Insight\s*-\s*level Scores \(G-Eval\)/i,
      /Table 13:\s*Comparison of our agent performance/i,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8, skipRe: /^(?:Agent|Easy)/i });
    const rows = parsed.map((r) => {
      const m = r.label.match(/^(.+?)\s*\(([^)]+)\)$/);
      const harness = m ? m[1].trim() : 'ReActInsight';
      const rawModel = m ? m[2].trim() : r.label.trim();
      return {
        model: guardSnapshot(rawModel),
        harness,
        score: r.nums[3],
        metrics: {
          insight_easy: r.nums[0],
          insight_medium: r.nums[1],
          insight_hard: r.nums[2],
          summary_avg: r.nums[7],
        },
      };
    });
    if (rows.length < 4) throw new Error(`unidatabench: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
