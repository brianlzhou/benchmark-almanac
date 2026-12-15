import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.82.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.04113';

export default {
  benchmark: 'tabis',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TabIS (ACL 2024 Findings, Table 3), licensed under CC BY 4.0.',
  parts: {
    btis_totto: { name: 'B-TIS ToTTo', group: 'Task Splits', unit: '%', better: 'higher' },
    btis_hitab: { name: 'B-TIS HiTab', group: 'Task Splits', unit: '%', better: 'higher' },
    sutis_totto: { name: 'SU-TIS ToTTo', group: 'Task Splits', unit: '%', better: 'higher' },
    sutis_hitab: { name: 'SU-TIS HiTab', group: 'Task Splits', unit: '%', better: 'higher' },
    mtis_totto: { name: 'M-TIS ToTTo', group: 'Task Splits', unit: '%', better: 'higher' },
    mtis_hitab: { name: 'M-TIS HiTab', group: 'Task Splits', unit: '%', better: 'higher' },
  },
  headline:
    'Average two-option accuracy (%) across all six TabIS table information seeking splits (B-TIS, SU-TIS, and M-TIS on ToTTo and HiTab) in Table 3 of the ACL 2024 Findings paper, with per-split accuracies in parts. Higher is better. Exact GPT snapshots follow Footnote 4 and Table 3.',
  aliases: {
    'Gemini-1.0-Pro': 'gemini-1-0-pro',
    'GPT-3.5-turbo-instruct': 'gpt-3-5-turbo-instruct',
    'GPT-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'GPT-3.5-turbo-16k': 'gpt-3-5-turbo-16k',
    'GPT-4-turbo-1106': 'gpt-4-turbo-nov-2023',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'Llama-2-70B-Chat': 'llama-2-chat-70b',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Tulu-2-DPO-70B': 'tulu-2-dpo-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /B-TIS\s+SU-TIS\s+M-TIS/i, /Table 3:/i, 3000);
    const parsed = parsePdfRows(sec, { minNums: 7, maxNums: 7 });

    const mapModel = (raw: string): string => {
      if (/^Gemini-pro$/i.test(raw)) return 'Gemini-1.0-Pro';
      if (/^Llama2-7b-chat$/i.test(raw)) return 'Llama-2-7B-Chat';
      if (/^Llama2-13b-chat$/i.test(raw)) return 'Llama-2-13B-Chat';
      if (/^Llama2-70b-chat$/i.test(raw)) return 'Llama-2-70B-Chat';
      if (/^TableLlama-7b$/i.test(raw)) return 'TableLlama-7B';
      if (/^Mistral-7b-instruct-v0\.2$/i.test(raw)) return 'Mistral-7B-Instruct-v0.2';
      if (/^Mixtral-8\*7b-instruct$/i.test(raw)) return 'Mixtral-8x7B-Instruct-v0.1';
      if (/^Tulu2-70b-DPO$/i.test(raw)) return 'Tulu-2-DPO-70B';
      return raw;
    };

    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [bt, bh, st, sh, mt, mh, avg] = r.nums;
      return {
        model: mapModel(r.label),
        score: avg,
        metrics: {
          btis_totto: bt,
          btis_hitab: bh,
          sutis_totto: st,
          sutis_hitab: sh,
          mtis_totto: mt,
          mtis_hitab: mh,
        },
      };
    });
    if (rows.length !== 12) throw new Error(`tabis: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
