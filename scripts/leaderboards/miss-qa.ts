import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.957.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2507.10787';

// Exact snapshots verified in Appendix Table 6 (lines 1178-1202 of 2025.findings-acl.957.pdf)
const EXACT_MODEL: Record<string, string> = {
  'o4-mini': 'o4-mini-2025-04-16',
  'GPT-4.1': 'gpt-4.1-2025-04-14',
  'GPT-4.1-mini': 'gpt-4.1-mini-2025-04-14',
  'Gemini-2.5-Flash': 'gemini-2.5-flash-preview-05-20',
  'GPT-4o': 'gpt-4o-2024-08-06',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
  'Qwen2-VL-72B': 'Qwen2-VL-72B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2-VL-7B': 'Qwen2-VL-7B-Instruct',
  'Pixtral-12b': 'Pixtral-12B-2409',
  'Phi-3.5-Vision': 'Phi-3.5-vision-instruct',
};

export default {
  benchmark: 'miss-qa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MISS-QA (ACL 2025 Findings, 2025.findings-acl.957, Table 4), licensed under CC BY 4.0.',
  parts: {
    design_rationale: { name: 'Design Rationale', unit: 'score' },
    implem_details: { name: 'Implementation Details', unit: 'score' },
    literature_bkgd: { name: 'Literature Background', unit: 'score' },
    experiment_results: { name: 'Experiment Results', unit: 'score' },
    other: { name: 'Other', unit: 'score' },
    unanswerable: { name: 'Unanswerable', unit: 'score' },
  },
  aliases: {
    'o4-mini-2025-04-16': 'o4-mini',
    'gpt-4.1-2025-04-14': 'gpt-4-1',
    'gpt-4.1-mini-2025-04-14': 'gpt-4-1-mini',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Mistral-Small-3.1-24B': 'mistral-small-3-1',
    'Pixtral-12B-2409': 'pixtral-12b',
    'Phi-3.5-vision-instruct': 'phi-3-5-vision-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Design\s+Implem\.\s+Literature[\s\S]{0,1200}Testmini/i,
      /Table 4:\s*Model performance on the MISS-QA/i,
      15000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 7,
      maxNums: 7,
      skipRe: /^(?:Human Expert|Baselines|Proprietary|Open-Source|Model|Design)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [designRationale, implemDetails, literatureBkgd, experimentResults, other, unanswerable, testmini] = r.nums;
      const mapped = EXACT_MODEL[r.label] ?? r.label;
      return {
        model: guardSnapshot(mapped),
        score: testmini,
        metrics: {
          design_rationale: designRationale,
          implem_details: implemDetails,
          literature_bkgd: literatureBkgd,
          experiment_results: experimentResults,
          other,
          unanswerable,
        },
      };
    });
    if (rows.length !== 18) throw new Error(`miss-qa: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
