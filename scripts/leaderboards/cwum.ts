import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.691.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.691/';

export default {
  benchmark: 'cwum',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CWUM (EMNLP 2024 Findings, Table 2), licensed under CC BY 4.0.',
  parts: {
    chinese_tasks: { name: 'Chinese Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Average exact-match accuracy (%) across all ten English character- and word-level understanding tasks on the full test set in Table 2 of the CWUM paper (EMNLP 2024 Findings), with average accuracy across five Chinese tasks included where evaluated. Higher is better. All 12 open-weight models in Table 2 are base checkpoints per Section 4.1. GPT-4 (evaluated on a 100-sample subset) and Human Performance are excluded to preserve apples-to-apples comparisons. Undated Mistral-7B is guarded.',
  aliases: {
    'LLaMA-2-7B': 'llama-2-7b',
    'LLaMA-2-70B': 'llama-2-70b',
    'LLaMA-3-8B': 'llama-3-8b',
    'LLaMA-3-70B': 'llama-3-70b',
    'Qwen-7B': 'qwen-7b',
    'Mixtral-8x7B': 'mixtral-8x7b',
    'Yi-6B': 'yi-6b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+English Tasks\s+Chinese Tasks/i, /Table 2:/i, 3000);
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /\b(LLaMA-2-7B|LLaMA-3-8B|Qwen-7B|Mistral-7B|Baichuan2-7B|ChatGLM3-6B|Yi-6B|LLaMA-2-70B|LLaMA-3-70B|Qwen-72B|Mixtral-8x7B|DeepSeek-67B)\s+(\d+(?:\.\d+)?)\s+(-|\d+(?:\.\d+)?)(?:\s|$)/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = m[1];
      const en = Number(m[2]);
      const zh = m[3] === '-' ? undefined : Number(m[3]);
      rows.push({
        model: guardSnapshot(rawName),
        score: en,
        ...(zh !== undefined ? { metrics: { chinese_tasks: zh } } : {}),
      });
    }
    if (rows.length !== 12) throw new Error(`cwum: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
