import type { Leaderboard, LeaderboardRow } from './types.ts';
import { isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1319.pdf';

const board: Leaderboard = {
  benchmark: 'specsqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1319/',
  feed: FEED,
  terms: 'Table 2 from the SpecsQA Findings of EMNLP 2026 paper (2026.findings-emnlp.1319, ACL Anthology, CC BY 4.0).',
  headline: 'Factual correctness F1 (0 to 1) on SpecsQA from Table 2 for standalone gpt-oss-120b (LLM only) and twelve RAG systems backed by gpt-oss-120b and Qwen3-Embedding-4B, with list matching F1, pairwise LLM-as-a-judge, and token usage in stats.',
  harnesses: 'system',
  stats: {
    listMatchF1: { name: 'List Matching (F1)', unit: 'score', better: 'higher' },
    laaj: { name: 'Pairwise LLM-as-a-Judge', unit: 'score', better: 'higher' },
    objListMatchF1: { name: 'Objective List Matching (F1)', unit: 'score', better: 'higher' },
    indexingTokens: { name: 'Indexing Tokens', unit: 'millions', better: 'lower' },
    queryTokens: { name: 'Query Tokens', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 2:\s*Comparison between DualGraph and state-of-the-art baselines on SpecsQA\./,
      /Table 3:\s*Ablation/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-+_ ()]+?)\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].replace(/\s*\(our\)\s*$/i, '').trim();
      if (isRefRow(raw)) continue;
      const metrics = {
        listMatchF1: Number(m[3]),
        laaj: Number(m[4]),
        objListMatchF1: Number(m[5]),
        indexingTokens: Number(m[6]),
        queryTokens: Number(m[7]),
      };
      // Section 4.1: all experiments use GPT-OSS-120B as the underlying LLM and Qwen3-Embedding-4B for retrieval.
      if (/^LLM only$/i.test(raw)) {
        rows.push({
          model: 'gpt-oss-120b',
          score: Number(m[2]),
          metrics,
        });
      } else {
        rows.push({
          model: 'gpt-oss-120b',
          harness: raw,
          models: ['gpt-oss-120b', 'Qwen3-Embedding-4B'],
          score: Number(m[2]),
          metrics,
        });
      }
    }
    if (rows.length < 13) throw new Error('SpecsQA Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
