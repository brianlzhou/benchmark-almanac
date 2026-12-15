import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.240.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2508.10991';

// Exact Hugging Face checkpoints verified in Section 5.2 footnotes 2-8 of 2026.findings-acl.240.pdf
const MODEL_MAP: Record<string, string> = {
  'GPT-4o-mini': 'GPT-4o-mini',
  'Deepseek-chat': 'DeepSeek-chat (snapshot unspecified)',
  'Mistral:7B': 'Mistral-7B-v0.1',
  'Qwen2.5:0.5B': 'Qwen2.5-0.5B',
  'Llama3:8B': 'Meta-Llama-3-8B',
  'Tinyllama:1.1B': 'TinyLlama-1.1B-Chat-v1.0',
  'Llama2:13B': 'Llama-2-13b-chat',
  'Gemma:7B': 'Gemma-7B',
};

export default {
  benchmark: 'mcp-attackbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MCP-AttackBench (ACL 2026 Findings, 2026.findings-acl.240, Table 6), licensed under CC BY 4.0.',
  harnesses: 'system',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1 Score', unit: '%', better: 'higher' },
    latency: { name: 'Latency', unit: 'ms', better: 'lower' },
  },
  aliases: {
    'Mistral-7B-v0.1': 'mistral-7b-v0-1',
    'Qwen2.5-0.5B': 'qwen2-5-0-5b',
    'Meta-Llama-3-8B': 'llama-3-8b',
    'Llama-2-13b-chat': 'llama-2-chat-13b',
    'Gemma-7B': 'gemma-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 6:\s*Comprehensive Performance and Efficiency Gain/i,
      /Average\s+\d+\.\d+/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4o-mini|Deepseek-chat|Mistral:7B|Qwen2\.5:0\.5B|Llama3:8B|Tinyllama:1\.1B|Llama2:13B|Gemma:7B)\s+((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s+[+-]\d+(?:\.\d+)?\s+\d+(?:\.\d+)?×?\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(MODEL_MAP[m[1]] ?? m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [sAcc, sPrec, sRec, sF1, sTime, gAcc, gPrec, gRec, gF1, gTime] = nums;
      rows.push({
        model,
        score: sAcc,
        metrics: {
          precision: sPrec,
          recall: sRec,
          f1: sF1,
          latency: sTime,
        },
      });
      rows.push({
        model,
        harness: 'MCP-Guard',
        score: gAcc,
        metrics: {
          precision: gPrec,
          recall: gRec,
          f1: gF1,
          latency: gTime,
        },
      });
    }
    if (rows.length !== 16) throw new Error(`mcp-attackbench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
