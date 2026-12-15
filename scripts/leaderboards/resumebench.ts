import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.1626.pdf';

// Section 4.1 explicitly states all open-source models are official instruct or chat versions.
const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-0.5B': 'Qwen2.5-0.5B-Instruct',
  'Llama-3.2-1B': 'Llama-3.2-1B-Instruct',
  'Qwen-2.5-1.5B': 'Qwen2.5-1.5B-Instruct',
  'Qwen-2.5-3B': 'Qwen2.5-3B-Instruct',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Qwen-2.5-7B': 'Qwen2.5-7B-Instruct',
  'Llama3.1-8B': 'Llama-3.1-8B-Instruct',
  'Falcon3-7B': 'Falcon3-7B-Instruct',
  'Qwen2.5-Coder-7B': 'Qwen2.5-Coder-7B-Instruct',
  'CodeLlama-7B': 'CodeLlama-7B-Instruct',
  'Qwen-2.5-14B': 'Qwen2.5-14B-Instruct',
  'Qwen-2.5-32B': 'Qwen2.5-32B-Instruct',
  'CodeLlama-34B': 'CodeLlama-34B-Instruct',
  'Qwen2.5-Coder-32B': 'Qwen2.5-Coder-32B-Instruct',
  'Qwen-2.5-72B': 'Qwen2.5-72B-Instruct',
  'Llama3.1-70B': 'Llama-3.1-70B-Instruct',
  'Ministral-8B-2410': 'Ministral-8B-Instruct-2410',
  'Mistral-Small-24B-2501': 'Mistral-Small-24B-Instruct-2501',
};

const board: Leaderboard = {
  benchmark: 'resumebench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1626/',
  feed: FEED,
  terms: 'Table 4 from the ResumeBench EMNLP 2025 paper (2025.emnlp-main.1626, ACL Anthology, CC BY 4.0).',
  headline: 'Table 4 reports five metrics over all 2,500 samples with no single overall score, so the headline is Key Match Ratio (KM Ratio, %), with JSON Success Rate, ROUGE-L, BERTScore, and Tree Edit Distance in stats.',
  aliases: {
    'Ministral-8B-Instruct-2410': 'ministral-8b',
    'Mistral-Small-24B-Instruct-2501': 'mistral-small-3',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
  },
  stats: {
    sr: { name: 'JSON Success Rate (SR)', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: '%', better: 'higher' },
    ted: { name: 'Tree Edit Distance (TED)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 4:\s*Performance of LLMs on ResumeBench\. The Metrics Are Computed as The Average Score across All/i,
      /A\s+All Samples Performance|B\s+Few-shot/i,
      1000,
    );
    // Table 4 caption appears BELOW its rows on page 13, so grab page 13 directly.
    const page13 = text.split('\f').find((p) => /Table 4:\s*Performance of LLMs on ResumeBench/.test(p));
    if (!page13 || !sec) throw new Error('resumebench: Table 4 page not found');
    const block = page13.slice(0, page13.search(/Table 4:\s*Performance of LLMs on ResumeBench/));
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s+(?:API|Local)\s+((?:\d+\.\d+\s*){10})\s*$/);
      if (!m) continue;
      const rawName = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [srJ, srNo, kmJ, kmNo, tedJ, tedNo, rlJ, rlNo, bsJ, bsNo] = nums;
      const model = MODEL_MAP[rawName] ?? guardSnapshot(rawName);
      rows.push({
        model,
        setting: 'With JSON mode',
        score: round(kmJ * 100, 2),
        metrics: {
          sr: round(srJ * 100, 2),
          rougeL: round(rlJ * 100, 2),
          bertScore: round(bsJ * 100, 2),
          ted: round(tedJ, 2),
        },
      });
      rows.push({
        model,
        setting: 'Without JSON mode',
        score: round(kmNo * 100, 2),
        metrics: {
          sr: round(srNo * 100, 2),
          rougeL: round(rlNo * 100, 2),
          bertScore: round(bsNo * 100, 2),
          ted: round(tedNo, 2),
        },
      });
    }
    if (rows.length !== 48) throw new Error(`resumebench: expected 48 rows (24 models x 2 modes) from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
