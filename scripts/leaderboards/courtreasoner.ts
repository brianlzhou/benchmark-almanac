import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1787.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.1787/';

const MODEL_MAP: Record<string, string> = {
  o3: 'o3',
  Claude: 'Claude 3.7 Sonnet',
  'G-Pro': 'Gemini Pro (version unspecified)',
  'G-Flash': 'Gemini 2.0 Flash',
  'Qwen2.5': 'Qwen2.5-72B',
};

export default {
  benchmark: 'courtreasoner',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CourtReasoner (EMNLP 2025, 2025.emnlp-main.1787, Table 7), licensed under CC BY 4.0.',
  parts: {
    ct: { name: 'Citation Relevance', unit: '%' },
    cs: { name: 'Constraint Extraction', unit: '%' },
    ag: { name: 'Argument Validity', unit: '%' },
  },
  headline:
    'Mean Spearman correlation (%) with human legal experts across all 15 agent-perturbation conditions and three rubric dimensions (Citation Relevance, Constraint Extraction, Argument Validity) in the CourtReasoner meta-evaluation benchmark (EMNLP 2025, Table 7). Section 4.1 and References identify Claude as Claude 3.7 Sonnet, Qwen2.5 as Qwen2.5-72B, and G-Flash as undated Gemini 2.0 Flash (guarded).',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 7:\s*Meta-evaluation on citation relevance/i,
      /Gemini outputs,\s*performs poorly/i,
      4000,
    );
    const byModel = new Map<string, { ct?: number[]; cs?: number[]; ag?: number[] }>();
    let current = '';
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(o3|Claude|G-Pro|G-Flash|Qwen2\.5)\s+)?(CT|CS|AG)\s+((?:-?\d+\s+){14}-?\d+)\s*$/,
      );
      if (!m) continue;
      if (m[1]) current = m[1];
      if (!current) continue;
      const asp = m[2].toLowerCase() as 'ct' | 'cs' | 'ag';
      const nums = m[3].trim().split(/\s+/).map(Number);
      const entry = byModel.get(current) ?? {};
      entry[asp] = nums;
      byModel.set(current, entry);
    }
    const mean = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
    const rows: LeaderboardRow[] = [];
    for (const [raw, entry] of byModel.entries()) {
      if (!entry.ct || !entry.cs || !entry.ag) {
        throw new Error(`courtreasoner: incomplete aspects for ${raw}`);
      }
      const mapped = MODEL_MAP[raw] ?? raw;
      const ct = round(mean(entry.ct), 2);
      const cs = round(mean(entry.cs), 2);
      const ag = round(mean(entry.ag), 2);
      const overall = round((mean(entry.ct) + mean(entry.cs) + mean(entry.ag)) / 3, 2);
      rows.push({
        model: guardSnapshot(mapped),
        score: overall,
        metrics: { ct, cs, ag },
      });
    }
    if (rows.length !== 5) throw new Error(`courtreasoner: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
