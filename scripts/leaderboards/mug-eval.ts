import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.1061.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.14395';

export default {
  benchmark: 'mug-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MUG-Eval (EMNLP 2025 Findings, 2025.findings-emnlp.1061, Tables 2 and 5), licensed under CC BY 4.0.',
  parts: {
    twenty_q: { name: 'Easy Twenty Questions', group: 'Task', unit: '%', better: 'higher' },
    mcq_conv: { name: 'MCQ Conversation', group: 'Task', unit: '%', better: 'higher' },
    code_recon: { name: 'Code Reconstruction', group: 'Task', unit: '%', better: 'higher' },
    english: { name: 'English', group: 'Resource Level', unit: '%', better: 'higher' },
    res_high_tier: { name: 'High-Resource', group: 'Resource Level', unit: '%', better: 'higher' },
    mid_resource: { name: 'Mid-Resource', group: 'Resource Level', unit: '%', better: 'higher' },
    res_low_tier: { name: 'Low-Resource', group: 'Resource Level', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean task accuracy (%) across all three MUG-Eval tasks (Easy Twenty Questions, MCQ Conversation, and Code Reconstruction) averaged over 30 languages from Table 2 (EMNLP 2025 Findings). Higher is better. Exact API and Hugging Face checkpoints follow Table 5.',
  aliases: {
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'Qwen/Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen/Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'meta-llama/Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'meta-llama/Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec5 = sliceBetween(text, /Model\s+Model Identifier\s+API Provider/i, /Table 5:/i, 2000);
    const idMap = new Map<string, string>();
    for (const line of sec5.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT-4o-mini|GPT-4o|Gemini-2\.5-flash|Gemini-2\.0-flash|Qwen2\.5-72B|Qwen2\.5-7B|Llama-3\.3-70B|Llama-3\.1-8B)\s+(\S+)/);
      if (m) idMap.set(m[1], m[2]);
    }
    if (idMap.size !== 8) throw new Error(`mug-eval: expected 8 Table 5 identifiers, got ${idMap.size}`);

    const sec2 = sliceBetween(text, /Easy Twenty Questions\s+MCQ Conversation\s+Code Reconstruction/i, /Table 2:/i, 4000);
    const parsed = parsePdfRows(sec2, { minNums: 15, maxNums: 15 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const fullId = idMap.get(r.label);
      if (!fullId) continue;
      const [tqAll, tqEng, tqHigh, tqMid, tqLow, mcqAll, mcqEng, mcqHigh, mcqMid, mcqLow, codeAll, codeEng, codeHigh, codeMid, codeLow] = r.nums;
      rows.push({
        model: guardSnapshot(fullId),
        score: round((tqAll + mcqAll + codeAll) / 3, 2),
        metrics: {
          twenty_q: tqAll,
          mcq_conv: mcqAll,
          code_recon: codeAll,
          english: round((tqEng + mcqEng + codeEng) / 3, 2),
          res_high_tier: round((tqHigh + mcqHigh + codeHigh) / 3, 2),
          mid_resource: round((tqMid + mcqMid + codeMid) / 3, 2),
          res_low_tier: round((tqLow + mcqLow + codeLow) / 3, 2),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`mug-eval: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
