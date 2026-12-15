import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.964.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.16033';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^o1\s*\(1217\)$/i.test(s)) return 'o1-2024-12-17';
  if (/^GPT-4o\s*\(1120\)$/i.test(s)) return 'gpt-4o-2024-11-20';
  return guardSnapshot(s);
}

export default {
  benchmark: 'mmir',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MMIR (ACL Anthology 2025.findings-acl.964, Table 2), licensed under CC BY 4.0.',
  headline:
    'Open-ended overall inconsistency detection accuracy (%) across all 534 MMIR artifacts from Table 2, with Open-ended artifact splits and Multiple-choice overall and artifact accuracies in parts. Section 4 explicitly dates o1 (1217) and GPT-4o (1120).',
  aliases: {
    'o1-2024-12-17': 'o1',
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Llama-3.2-90B-Vision-Instruct': 'llama-3-2-90b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'Phi-3.5-Vision-4B': 'phi-3-5-vision-instruct',
  },
  parts: {
    openWeb: { name: 'Open-Ended Web', group: 'Open-Ended' },
    openOffice: { name: 'Open-Ended Office', group: 'Open-Ended' },
    openPoster: { name: 'Open-Ended Poster', group: 'Open-Ended' },
    mcqOverall: { name: 'Multiple-Choice Overall', group: 'Multiple-Choice' },
    mcqWeb: { name: 'Multiple-Choice Web', group: 'Multiple-Choice' },
    mcqOffice: { name: 'Multiple-Choice Office', group: 'Multiple-Choice' },
    mcqPoster: { name: 'Multiple-Choice Poster', group: 'Multiple-Choice' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2:\s*The accuracy of six MLLMs under the two evaluation settings/i,
      /Figure 4:\s*Fine-grained analysis/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:Models|Proprietary|Open-sourced)/i,
    });

    if (parsed.length !== 8) {
      throw new Error(`mmir: expected 8 model rows in Table 2, got ${parsed.length}`);
    }

    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[3],
      metrics: {
        openWeb: r.nums[0],
        openOffice: r.nums[1],
        openPoster: r.nums[2],
        mcqWeb: r.nums[4],
        mcqOffice: r.nums[5],
        mcqPoster: r.nums[6],
        mcqOverall: r.nums[7],
      },
    }));
  },
} satisfies Leaderboard;
