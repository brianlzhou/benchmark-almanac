import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-long.424.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2311.09702';

export default {
  benchmark: 'eureqa-shortcuts',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from EUREQA (NAACL 2024, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    hard_d1_icl: { name: 'Hard Depth 1 (ICL)', group: 'Reasoning Depth (ICL)', unit: '%', better: 'higher' },
    hard_d2_icl: { name: 'Hard Depth 2 (ICL)', group: 'Reasoning Depth (ICL)', unit: '%', better: 'higher' },
    hard_d3_icl: { name: 'Hard Depth 3 (ICL)', group: 'Reasoning Depth (ICL)', unit: '%', better: 'higher' },
    hard_d4_icl: { name: 'Hard Depth 4 (ICL)', group: 'Reasoning Depth (ICL)', unit: '%', better: 'higher' },
    hard_d1_direct: { name: 'Hard Depth 1 (Direct)', group: 'Reasoning Depth (Direct)', unit: '%', better: 'higher' },
    hard_d2_direct: { name: 'Hard Depth 2 (Direct)', group: 'Reasoning Depth (Direct)', unit: '%', better: 'higher' },
    hard_d3_direct: { name: 'Hard Depth 3 (Direct)', group: 'Reasoning Depth (Direct)', unit: '%', better: 'higher' },
    hard_d4_direct: { name: 'Hard Depth 4 (Direct)', group: 'Reasoning Depth (Direct)', unit: '%', better: 'higher' },
    hard_d5_direct: { name: 'Hard Depth 5 (Direct)', group: 'Reasoning Depth (Direct)', unit: '%', better: 'higher' },
    easy_d5_icl: { name: 'Easy Depth 5 (ICL)', group: 'Easy Split', unit: '%', better: 'higher' },
    easy_d5_direct: { name: 'Easy Depth 5 (Direct)', group: 'Easy Split', unit: '%', better: 'higher' },
  },
  headline:
    'Accuracy (%) on the full five-layer EUREQA Hard set (d=5) with two-shot in-context learning (ICL) in Tables 2 and 3 of the NAACL 2024 paper, matching the primary headline reported in the abstract, with depths d=1 to d=5 under direct and ICL prompting in parts. Higher is better. Section 3.1 specifies gpt-3.5-turbo-0301, Gemini 1.0 Pro, and gpt-4-0314, and Table 3 specifies Llama-2-7B/13B chat variants.',
  aliases: {
    'gpt-3.5-turbo-0301': 'gpt-3-5-turbo-mar-2023',
    'Gemini-1.0-Pro': 'gemini-1-0-pro',
    'gpt-4-0314': 'gpt-4-mar-2023',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /depth\s+d=1\s+d=2\s+d=3\s+d=4\s+d=5/i, /Table 2:/i, 2000);
    const parsed2 = parsePdfRows(sec2, { minNums: 12, maxNums: 12 });
    if (parsed2.length !== 3) throw new Error(`eureqa-shortcuts: expected 3 rows in Table 2, got ${parsed2.length}`);

    const sec3 = sliceBetween(text, /Llama-2-7b\s+\d/i, /Table 3:/i, 2000);
    const parsed3 = parsePdfRows(sec3, { minNums: 10, maxNums: 10 });
    if (parsed3.length !== 3) throw new Error(`eureqa-shortcuts: expected 3 rows in Table 3, got ${parsed3.length}`);

    const mapModel = (raw: string): string => {
      if (/^ChatGPT$/i.test(raw)) return 'gpt-3.5-turbo-0301';
      if (/^Gemini-Pro$/i.test(raw)) return 'Gemini-1.0-Pro';
      if (/^GPT-4$/i.test(raw)) return 'gpt-4-0314';
      if (/^Llama-2-7b$/i.test(raw)) return 'Llama-2-7B-Chat';
      if (/^Llama-2-13b$/i.test(raw)) return 'Llama-2-13B-Chat';
      if (/^Llama-2-70b$/i.test(raw)) return 'Llama-2-70B-Instruct';
      return raw;
    };

    const rows: LeaderboardRow[] = [];
    for (const r of [...parsed2, ...parsed3]) {
      const [d1d, d1i, d2d, d2i, d3d, d3i, d4d, d4i, d5d, d5i, e5d, e5i] = r.nums;
      const metrics: Record<string, number> = {
        hard_d1_icl: d1i,
        hard_d2_icl: d2i,
        hard_d3_icl: d3i,
        hard_d4_icl: d4i,
        hard_d1_direct: d1d,
        hard_d2_direct: d2d,
        hard_d3_direct: d3d,
        hard_d4_direct: d4d,
        hard_d5_direct: d5d,
      };
      if (e5d !== undefined && e5i !== undefined) {
        metrics.easy_d5_direct = e5d;
        metrics.easy_d5_icl = e5i;
      }
      rows.push({
        model: mapModel(r.label),
        score: d5i,
        metrics,
      });
    }
    return rows;
  },
} satisfies Leaderboard;
