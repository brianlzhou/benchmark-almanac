import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1332.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-acl.1332/';

export default {
  benchmark: 'mindvoyager',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from MindVoyager (ACL 2025 Findings, Table 3), licensed under CC BY 4.0.`,
  parts: {
    cder_easy: { name: 'CDER Easy', unit: '%', better: 'higher' },
    cder_normal: { name: 'CDER Normal', unit: '%', better: 'higher' },
    cder_hard: { name: 'CDER Hard', unit: '%', better: 'higher' },
    idss_avg: { name: 'IDSS Average', unit: '%', better: 'higher' },
    ctrs_avg: { name: 'CTRS Average', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Cognitive Diagram Exposure Rate (CDER, %) averaged across Easy, Normal, and Hard client simulation levels from Table 3 of the MindVoyager paper (ACL 2025 Findings), alongside average Induced Diagram Similarity Score (IDSS) and Cognitive Therapy Rating Scale (CTRS). Undated GPT-4o and GPT-4o-mini checkpoints are guarded.',
  aliases: {
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Llama-3.1-70B': 'llama-3-1-70b-instruct',
    'Claude-3.5-Haiku': 'claude-3-5-haiku',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /CDER\s+IDSS\s+CTRS\s+CDER\s+IDSS\s+CTRS/i,
      /Table 3:\s*Cognitive diagram exposure rate/i,
      3000,
    );
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9, skipRe: /^(?:Models|CDER|Easy)/i });
    const rows = parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round((r.nums[0] + r.nums[3] + r.nums[6]) / 3, 2),
      metrics: {
        cder_easy: r.nums[0],
        cder_normal: r.nums[3],
        cder_hard: r.nums[6],
        idss_avg: round((r.nums[1] + r.nums[4] + r.nums[7]) / 3, 2),
        ctrs_avg: round((r.nums[2] + r.nums[5] + r.nums[8]) / 3, 2),
      },
    }));
    if (rows.length < 6) throw new Error(`mindvoyager: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
