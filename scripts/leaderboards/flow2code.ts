import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.425.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.02073';

function parseMcEvalAvg(sec: string): Map<string, number> {
  // Second half of each Flow2Code Pass@1 table has 14 columns ending in Avg
  const m = new Map<string, number>();
  const rows = parsePdfRows(sec, { minNums: 14, maxNums: 14, skipRe: /^(?:Model|Variance|Avg|CPP)/i });
  for (const r of rows) {
    // Only the second half has Fortran/HTML/Avg; rows appear twice per table (1st half then 2nd half), so overwriting keeps the 2nd half's last column = Avg!
    m.set(r.label, r.nums[13]);
  }
  return m;
}

export default {
  benchmark: 'flow2code',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from Flow2Code (ACL 2025 Findings, Tables 3, 5, and 6), licensed under CC BY 4.0.`,
  parts: {
    code_flowchart: { name: 'Code Flowchart (Pass@1)', unit: '%', better: 'higher' },
    uml_flowchart: { name: 'UML Flowchart (Pass@1)', unit: '%', better: 'higher' },
    pseudocode_flowchart: { name: 'Pseudocode Flowchart (Pass@1)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Pass@1 (%) across all three Flow2Code flowchart modalities (Code Flowchart in Table 3, UML Flowchart in Appendix Table 5, and Pseudocode Flowchart in Appendix Table 6, ACL 2025 Findings). Section 4.3 and Appendix Table 4 specify Claude-3.5-Sonnet (2024.10), Gemini-2.0-Flash-Exp (2024.12), GPT-4o (2024.05), GLM-4V-Plus (2024.08), DeepSeek-VL2, InternVL2.5-MPO (8B/78B), LLaVA-OneVision (7B/72B), MiniCPM-V-2.6, and Qwen2-VL-Instruct (7B/72B). LoRA fine-tuned Qwen2-VL-7B-FT is kept separate.',
  aliases: {
    'Claude-3.5-Sonnet': 'claude-3-5-sonnet-october-2024',
    'GPT-4o': 'gpt-4o-may-2024',
    'DeepSeek-VL2': 'deepseek-vl2',
    'Intern-VL2.5-8B-MPO': 'internvl2-5-8b-mpo',
    'Intern-VL2.5-78B-MPO': 'internvl2-5-78b-mpo',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'LLaVA-OneVision-72B': 'llava-onevision-72b',
    'MiniCPM-V-2_6': 'minicpm-v-2-6',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(text, /ClassEval \(100\)\s+HumanEval-X \(164\)/i, /Table 3:\s*Pass@1 results for 13 LLMs/i, 10000);
    const sec5 = sliceBetween(text, /Table 4:\s*Details of the baseline model/i, /Table 5:\s*Pass@1 results for 13 LLMs on UML/i, 12000);
    const sec6 = sliceBetween(text, /Table 5:\s*Pass@1 results for 13 LLMs on UML/i, /Table 6:\s*Pass@1 results for 13 LLMs on the pseudocode/i, 12000);

    const codeMap = parseMcEvalAvg(sec3);
    const umlMap = parseMcEvalAvg(sec5);
    const pseudoMap = parseMcEvalAvg(sec6);

    const rows = [...codeMap.entries()].map(([model, code]) => {
      const uml = umlMap.get(model);
      const pseudo = pseudoMap.get(model);
      if (uml === undefined || pseudo === undefined) {
        throw new Error(`flow2code: missing UML/Pseudocode Pass@1 for ${model}`);
      }
      return {
        model,
        score: round((code + uml + pseudo) / 3, 2),
        metrics: {
          code_flowchart: code,
          uml_flowchart: uml,
          pseudocode_flowchart: pseudo,
        },
      };
    });
    if (rows.length < 13) throw new Error(`flow2code: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
