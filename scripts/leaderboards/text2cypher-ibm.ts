import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-industry.133.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-industry.133/';

export default {
  benchmark: 'text2cypher-ibm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Text2Cypher (EMNLP 2025 Industry, 2025.emnlp-industry.133, Table 3), licensed under CC BY 4.0.',
  parts: {
    ca: { name: 'Complex Aggregation (Zero-Shot)', group: 'Query Category', unit: '%' },
    cr: { name: 'Complex Retrieval (Zero-Shot)', group: 'Query Category', unit: '%' },
    eq: { name: 'Existence Queries (Zero-Shot)', group: 'Query Category', unit: '%' },
    sa: { name: 'Simple Aggregation (Zero-Shot)', group: 'Query Category', unit: '%' },
    sr: { name: 'Simple Retrieval (Zero-Shot)', group: 'Query Category', unit: '%' },
    few_shot_total: { name: 'Few-Shot Total', group: 'Prompting', unit: '%' },
  },
  headline:
    'Zero-shot total Execution Accuracy (%) on the Text2Cypher test set from Table 3 (EMNLP 2025 Industry), with zero-shot per-category accuracies and few-shot total accuracy reported in parts. Undated DeepSeek-V3 is guarded.',
  aliases: {
    'Llama-3-3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Llama-4-Maverick': 'llama-4-maverick',
    'DeepSeek-Coder-33B': 'deepseek-coder-33b',
    'Qwen2.5-72B': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Zero-shot and Few-shot performance comparison/i,
      /knowledge graph schema/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+\s+){5}\d+\.\d+)\s+([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+\s+){5}\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const model = guardSnapshot(cleanCell(m[1]));
      const [ca, cr, eq, sa, sr, total] = m[2].trim().split(/\s+/).map(Number);
      const fewShotNums = m[4].trim().split(/\s+/).map(Number);
      rows.push({
        model,
        score: total,
        metrics: {
          ca,
          cr,
          eq,
          sa,
          sr,
          few_shot_total: fewShotNums[5],
        },
      });
    }
    if (rows.length !== 10) throw new Error(`text2cypher-ibm: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
