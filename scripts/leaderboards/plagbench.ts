import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.384.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.16288';

function mapModel(raw: string): string {
  const s = raw.replace(/[’']/g, "'").trim();
  if (/^Llama2-70b-chat$/i.test(s)) return 'Llama-2-70b-chat';
  if (/^Llama3-70b-instruct$/i.test(s)) return 'Llama-3-70B-Instruct';
  if (/^Mixtral 8x7B-instruct$/i.test(s)) return 'Mixtral-8x7B-Instruct-v0.1';
  if (/^GPT-3\.5 Turbo$/i.test(s)) return 'gpt-3.5-turbo-1106';
  if (/^GPT-4 Turbo$/i.test(s)) return 'gpt-4-1106-preview';
  return s;
}

export default {
  benchmark: 'plagbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from PlagBench (NAACL 2025, Table 2), licensed under CC BY 4.0.',
  parts: {
    verbatim: { name: 'Verbatim Plagiarism', group: 'Plagiarism Type', unit: '%', better: 'higher' },
    originalAvg: { name: 'Original (No Plagiarism) Average', group: 'Plagiarism Type', unit: '%', better: 'higher' },
    paraphraseAvg: { name: 'Paraphrase Plagiarism Average', group: 'Plagiarism Type', unit: '%', better: 'higher' },
    summaryAvg: { name: 'Summary Plagiarism Average', group: 'Plagiarism Type', unit: '%', better: 'higher' },
    genLlama2: { name: 'Llama-2-70B-Chat Generator Avg', group: 'Source Generator', unit: '%', better: 'higher' },
    genGpt35: { name: 'GPT-3.5-Turbo Generator Avg', group: 'Source Generator', unit: '%', better: 'higher' },
    genGpt4: { name: 'GPT-4-Turbo Generator Avg', group: 'Source Generator', unit: '%', better: 'higher' },
  },
  headline:
    'Overall four-way plagiarism type classification accuracy (Acc, %) across original, verbatim, paraphrase, and summary plagiarism from Table 2 of the PlagBench paper (NAACL 2025). GPT-3.5 Turbo and GPT-4 Turbo use gpt-3.5-turbo-1106 and gpt-4-1106-preview per Section 3.1. Higher is better.',
  aliases: {
    'Llama-2-70b-chat': 'llama-2-chat-70b',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Detectors\s+Acc\s*\n\s*Verb\s+No\s+Para\s+Summ/i, /Table 2:/i, 3000)
      // Fix PDF OCR/typesetting typo "5l.85%" on Prepostseo row.
      .replace(/\b5l\.85%/g, '51.85%');

    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    if (parsed.length !== 8) throw new Error(`plagbench: expected 8 detector rows, got ${parsed.length}`);

    return parsed.map((r) => {
      const [verb, lNo, lPara, lSumm, g3No, g3Para, g3Summ, g4No, g4Para, g4Summ, acc] = r.nums;
      return {
        model: mapModel(r.label),
        score: acc,
        metrics: {
          verbatim: verb,
          originalAvg: round((lNo + g3No + g4No) / 3, 2),
          paraphraseAvg: round((lPara + g3Para + g4Para) / 3, 2),
          summaryAvg: round((lSumm + g3Summ + g4Summ) / 3, 2),
          genLlama2: round((lNo + lPara + lSumm) / 3, 2),
          genGpt35: round((g3No + g3Para + g3Summ) / 3, 2),
          genGpt4: round((g4No + g4Para + g4Summ) / 3, 2),
        },
      };
    });
  },
} satisfies Leaderboard;
