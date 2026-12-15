import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1503.pdf';

// Appendix D.2 specifies instruction-tuned checkpoints: Llama-3.1-8B-Instruct, Qwen3-8B, Gemma-2-9B-Instruct.
const MODEL_MAP: Record<string, string> = {
  'LLAMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Qwen3-8B': 'Qwen3-8B',
  'Gemma2-9B': 'Gemma-2-9B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'horizon-user-modeling',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1503/',
  feed: FEED,
  terms: 'Tables 6 and 7 from the HORIZON Findings of ACL 2026 paper (2026.findings-acl.1503, ACL Anthology, CC BY 4.0).',
  headline: 'Mean Recall@100 averaged across zero-shot LLM Query Reformulation (Table 6) and Long-Horizon User Modeling (Table 7), with per-task Recall@100 in parts and Recall@10, Recall@50, and Precision@10 in stats.',
  parts: {
    queryReformR100: { name: 'Query Reformulation Recall@100', unit: 'score' },
    longHorizonR100: { name: 'Long-Horizon Modeling Recall@100', unit: 'score' },
  },
  stats: {
    queryReformR10: { name: 'Query Reformulation Recall@10', unit: 'score', better: 'higher' },
    queryReformR50: { name: 'Query Reformulation Recall@50', unit: 'score', better: 'higher' },
    queryReformP10: { name: 'Query Reformulation Precision@10', unit: 'score', better: 'higher' },
    longHorizonR10: { name: 'Long-Horizon Recall@10', unit: 'score', better: 'higher' },
    longHorizonR50: { name: 'Long-Horizon Recall@50', unit: 'score', better: 'higher' },
    longHorizonP10: { name: 'Long-Horizon Precision@10', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 6:\s*LLM-based Query Reformulation/,
      /relatively high accuracy|Table 8:/,
      1500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(LLAMA-3\.1-8B|Qwen3-8B|Gemma2-9B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(?:LLAMA-3\.1-8B|Qwen3-8B|Gemma2-9B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1];
      const qR10 = Number(m[2]);
      const qR50 = Number(m[3]);
      const qR100 = Number(m[4]);
      const qP10 = Number(m[5]);
      const lR10 = Number(m[8]);
      const lR50 = Number(m[9]);
      const lR100 = Number(m[10]);
      const lP10 = Number(m[11]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        setting: 'zero-shot',
        score: round((qR100 + lR100) / 2, 2),
        metrics: {
          queryReformR100: qR100,
          longHorizonR100: lR100,
          queryReformR10: qR10,
          queryReformR50: qR50,
          queryReformP10: qP10,
          longHorizonR10: lR10,
          longHorizonR50: lR50,
          longHorizonP10: lP10,
        },
      });
    }
    if (rows.length < 3) throw new Error('HORIZON Tables 6-7 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
