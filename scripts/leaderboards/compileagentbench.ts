import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.103.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.04254';

export default {
  benchmark: 'compileagentbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CompileAgentBench (ACL 2025, Table 1), licensed under CC BY 4.0.',
  harnesses: 'system',
  costPer: 'run',
  stats: {
    time_hours: { name: 'Total Time', unit: 'hours', better: 'lower' },
  },
  headline:
    'Compilation success rate (%) across 100 real-world C/C++ repositories in Table 1 of the CompileAgentBench paper (ACL 2025), comparing Readme-AI, RAG, and CompileAgent across seven LLMs. Higher is better. Run expense (USD) and total compilation time (hours) are preserved from Table 1. Undated GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Flash, and DeepSeek-V2.5 checkpoints are guarded.',
  aliases: {
    'LLama3.1-70B': 'llama-3-1-70b-instruct',
    'Mixtral-8×7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 1:\s*The Results of Different Baselines on CompileAgentBench/i, /The Oss-Fuzz-Gen project/i, 4000);
    const harnesses = ['Readme-AI', 'RAG', 'CompileAgent'] as const;
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const m = rawLine.match(/^\s*([A-Za-z0-9._×-]+)\s*\([^)]+\)\s+(.+)$/);
      if (!m) continue;
      const modelName = m[1].trim();
      const tail = m[2].trim();
      const triples = [...tail.matchAll(/(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/g)];
      if (triples.length < 3) continue;
      const lastThree = triples.slice(-3);
      for (let i = 0; i < 3; i++) {
        const csr = Number(lastThree[i][1]);
        const timeHours = Number(lastThree[i][2]);
        const expUsd = Number(lastThree[i][3]);
        rows.push({
          model: guardSnapshot(modelName),
          harness: harnesses[i],
          score: csr,
          cost: expUsd,
          metrics: { time_hours: timeHours },
        });
      }
    }
    if (rows.length < 18) throw new Error(`compileagentbench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
