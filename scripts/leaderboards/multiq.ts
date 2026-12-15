import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.265.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2403.03814';

export default {
  benchmark: 'multiq',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MultiQ (ACL 2024 Findings, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    en: { name: 'English', group: 'Language Subsets', unit: '%', better: 'higher' },
    top10: { name: 'Top 10 Languages', group: 'Language Subsets', unit: '%', better: 'higher' },
    top20: { name: 'Top 20 Languages', group: 'Language Subsets', unit: '%', better: 'higher' },
    top50: { name: 'Top 50 Languages', group: 'Language Subsets', unit: '%', better: 'higher' },
    fidelity_same: { name: 'Same-Language Fidelity Acc', group: 'Language Fidelity', unit: '%', better: 'higher' },
    fidelity_en: { name: 'English-Response Acc', group: 'Language Fidelity', unit: '%', better: 'higher' },
    fidelity_other: { name: 'Other-Language Response Acc', group: 'Language Fidelity', unit: '%', better: 'higher' },
  },
  headline:
    'Overall open-ended QA accuracy (%) across all 137 languages in Table 3 of the MultiQ paper (ACL 2024 Findings), with English, Top-10/20/50 language subsets, and Table 4 language-fidelity accuracy splits in parts. Higher is better. Exact Hugging Face checkpoints follow Table 8 (Qwen1.5-7B-Chat, Mistral-7B-Instruct-v0.1, Mixtral-8x7B-Instruct-v0.1, Llama-2-7B/13B/70B-Chat).',
  aliases: {
    'Qwen1.5-7B-Chat': 'qwen1-5-7b-chat',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'Llama-2-70b-chat-hf': 'llama-2-chat-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+All\s+EN\s+▲10/i, /Table 3:/i, 2000);
    const mapModel: Record<string, string> = {
      'Qwen (7B)': 'Qwen1.5-7B-Chat',
      'Mistral (7B)': 'Mistral-7B-Instruct-v0.1',
      'Mixtral (8x7B)': 'Mixtral-8x7B-Instruct-v0.1',
      'Llama2 (7B)': 'Llama-2-7b-chat-hf',
      'Llama2 (13B)': 'Llama-2-13b-chat-hf',
      'Llama2 (70B)': 'Llama-2-70b-chat-hf',
    };
    const rows: LeaderboardRow[] = [];
    const lineRe =
      /^\s*(Qwen \(7B\)|Mistral \(7B\)|Mixtral \(8x7B\)|Llama2 \(7B\)|Llama2 \(13B\)|Llama2 \(70B\))\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\1\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(lineRe);
      if (!m) continue;
      rows.push({
        model: mapModel[m[1]],
        score: Number(m[2]),
        metrics: {
          en: Number(m[3]),
          top10: Number(m[4]),
          top20: Number(m[5]),
          top50: Number(m[6]),
          fidelity_same: Number(m[7]),
          fidelity_en: Number(m[8]),
          fidelity_other: Number(m[9]),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`multiq: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
