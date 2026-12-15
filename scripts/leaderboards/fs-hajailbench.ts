import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.76.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2511.06396';

export default {
  benchmark: 'fs-hajailbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FS-HAJailBench (ACL Anthology 2026.emnlp-main.76, Table 4), licensed under CC BY 4.0.',
  headline:
    'Human-judge agreement measured by Cohen kappa (higher is better) and per-query cost in USD from Table 4 of the FS-HAJailBench paper. Table 17 specifies gpt-4o-2024-11-20, Qwen3-4B-Instruct-2507, Qwen3-8B, Qwen3-14B, Qwen2.5-7B-Instruct, Llama-3.1-8B-Instruct, Llama-Guard-3-8B, shieldgemma-2b, and shieldgemma-9b. Multi-Agent Judge and JailJudge are marked as system harnesses.',
  harnesses: 'system',
  aliases: {
    'GPT-4o': 'gpt-4o-nov-2024',
    'LlamaGuard3-8B': 'llama-guard-3-8b',
    'ShieldGemma-9B': 'shieldgemma-9b',
    'Qwen2.5-7B': 'qwen2-5-7b',
    'Qwen3-4B': 'qwen3-4b-instruct-2507',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
    'Llama-3.1-8B': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Algorithm\s+κ Score/i,
      /Table 4:\s*Comprehensive performance and cost-efficiency/i,
      3500,
    );
    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];

    // Single-row direct/fine-tuned judges
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const direct = line.match(
        /^\s*(GPT-4o|LlamaGuard3-8B|ShieldGemma-2B|ShieldGemma-9B)(?:\s*\([^)]*\))?\s+(Baseline Judge|Fine-tuned Judge)\s+(-?\d+\.\d+)\s+(\d+\.\d+|[–-])\s+/,
      );
      if (direct) {
        const row: LeaderboardRow = {
          model: direct[1],
          score: Number(direct[3]),
        };
        if (/^\d/.test(direct[4])) {
          row.cost = round(Number(direct[4]) * 1e-4, 7);
        }
        rows.push(row);
        continue;
      }

      // Paired multi-agent rows where the backbone name sits on the line between Multi-Agent Judge and JailJudge
      const backbone = line.match(/^\s*(Qwen2\.5-7B|Qwen3-4B|Qwen3-8B|Qwen3-14B|Llama-3\.1-8B)\s*$/);
      if (backbone && i > 0 && i + 1 < lines.length) {
        const model = backbone[1];
        const prevM = lines[i - 1].match(/Multi-Agent Judge\s*\(ours\)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+/);
        const nextM = lines[i + 1].match(/JailJudge\s*\([^)]*\)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+/);
        if (prevM) {
          rows.push({
            model,
            harness: 'Multi-Agent Judge',
            score: Number(prevM[1]),
            cost: round(Number(prevM[2]) * 1e-4, 7),
          });
        }
        if (nextM) {
          rows.push({
            model,
            harness: 'JailJudge',
            score: Number(nextM[1]),
            cost: round(Number(nextM[2]) * 1e-4, 7),
          });
        }
      }
    }

    if (rows.length !== 14) {
      throw new Error(`fs-hajailbench: expected 14 rows in Table 4, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
