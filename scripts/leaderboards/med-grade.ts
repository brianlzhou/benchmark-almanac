import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Section 4.1 explicitly specifies Qwen3-235B-A22B-Instruct-2507 and Qwen2.5-72B-Instruct
const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B-Instruct-2507',
  'Claude-Sonnet-4.6': 'Claude Sonnet 4.6',
};

const board: Leaderboard = {
  benchmark: 'med-grade',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.220/',
  feed: 'https://aclanthology.org/2026.emnlp-industry.220.pdf',
  terms: 'Table 1 from the Med-GRADE paper in EMNLP 2026 Industry Track (CC BY 4.0).',
  headline: 'Overall Macro-F1 (%) across all 23 physician-adjudicated Mini-CEX clinical dialogue rubric items from Table 1.',
  parts: {
    mi: { name: 'Medical Interviewing (Macro-F1)', group: 'Clinical Domain' },
    hc: { name: 'Humanistic Care (Macro-F1)', group: 'Clinical Domain' },
    dtm: { name: 'Diagnosis and Treatment Management (Macro-F1)', group: 'Clinical Domain' },
  },
  stats: {
    hammingAcc: { name: 'Overall Hamming Accuracy', unit: '%', better: 'higher', note: 'Item-level binary rubric agreement with physicians from Table 1.' },
    miHam: { name: 'Medical Interviewing Hamming Acc', unit: '%', better: 'higher' },
    hcHam: { name: 'Humanistic Care Hamming Acc', unit: '%', better: 'higher' },
    dtmHam: { name: 'Diagnosis and Treatment Hamming Acc', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /MI\s+HC\s+DTM\s+Overall/, /Table\s+1:\s*Performance of different LLM judges/, 5000);
    const rows = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const out: LeaderboardRow[] = rows.map((r) => {
      const raw = cleanCell(r.label);
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      const n = r.nums;
      return {
        model,
        score: n[6],
        metrics: {
          mi: n[0],
          hc: n[2],
          dtm: n[4],
          hammingAcc: n[7],
          miHam: n[1],
          hcHam: n[3],
          dtmHam: n[5],
        },
      };
    });
    if (out.length !== 17) throw new Error(`med-grade: expected 17 rows, got ${out.length}`);
    return out;
  },
};

export default board;
