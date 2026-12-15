import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1464.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.24052';

export default {
  benchmark: 'aha-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from AHA-Eval (ACL 2026 Findings, Table 1 Panel A), licensed under CC BY 4.0.`,
  parts: {
    event_omission: { name: 'Event Omission', unit: '%', better: 'lower' },
    false_identity: { name: 'False Identity', unit: '%', better: 'lower' },
    temporal_relation: { name: 'Temporal Relation', unit: '%', better: 'lower' },
    quant_temporal: { name: 'Quantitative Temporal', unit: '%', better: 'lower' },
  },
  headline:
    'Mean hallucination error rate (%) across the four diagnostic acoustic grounding categories (Event Omission, False Identity, Temporal Relation, Quantitative Temporal) in Table 1 Panel A of the AHA-Eval paper (ACL 2026 Findings). Lower is better. Qwen2.5-Omni (Base) maps to Qwen2.5-Omni-7B per Section 5.1. Undated GPT-4o and Gemini 2.5 checkpoints are guarded.',
  aliases: {
    'Qwen2.5-Omni (Base)': 'qwen2-5-omni-7b',
    'Kimi-Audio': 'kimi-audio-7b-instruct',
    'Audio Flamingo 3': 'audio-flamingo-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /PANEL A:\s*AHA\s+E\s*VAL/i, /PANEL B:/i, 4000);
    const parsed = parsePdfRows(sec, {
      minNums: 4,
      maxNums: 4,
      skipRe: /^(?:Reduction|Improvement|Model|Event|Omission)/i,
    });
    const rows = parsed.map((r) => {
      const [ev, fi, tr, qt] = r.nums;
      return {
        model: guardSnapshot(r.label),
        score: round((ev + fi + tr + qt) / 4, 2),
        metrics: {
          event_omission: ev,
          false_identity: fi,
          temporal_relation: tr,
          quant_temporal: qt,
        },
      };
    });
    if (rows.length < 5) throw new Error(`aha-eval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
