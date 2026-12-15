import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.54.pdf';

const MODEL_MAP: Record<string, string> = {
  'jina-reranker-v2': 'jina-reranker-v2-base-multilingual',
  'LdIR-Qwen2-reranker-1.5B': 'LdlR-Qwen2-reranker-1.5B',
  'Qwen3-Reranker-0.6B': 'Qwen3-Reranker-0.6B',
  'Qwen3-Reranker-8B': 'Qwen3-Reranker-8B',
};

const board: Leaderboard = {
  benchmark: 'fresco',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.54/',
  feed: FEED,
  terms: 'Table 1 from the FRESCO Findings of EMNLP 2026 paper (2026.findings-emnlp.54, ACL Anthology, CC BY 4.0).',
  headline: 'Mean Average Precision (MAP, 0 to 100 scale) averaged across Explicit and Implicit recency-seeking queries on FRESCO from Table 1, with per-query-type MAP in parts and mean MRR@10, nDCG@10, Hit Rate@10, and Obsolete Ratio in stats.',
  harnesses: 'system',
  parts: {
    explicitMap: { name: 'Explicit Recency-Seeking MAP', unit: 'score' },
    implicitMap: { name: 'Implicit Recency-Seeking MAP', unit: 'score' },
  },
  stats: {
    mrr10: { name: 'Mean MRR@10', unit: 'score', better: 'higher' },
    ndcg10: { name: 'Mean nDCG@10', unit: 'score', better: 'higher' },
    hitRate10: { name: 'Mean Hit Rate@10', unit: '%', better: 'higher' },
    obsoleteRatio: { name: 'Mean Obsolete Ratio', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 1:\s*FRESCO benchmark results for existing re-rankers\./,
      /passages ranked above the positive|Analysis\.\s*As shown in Table 1/,
      8000,
    );
    const lines = sec.split(/\r?\n/);
    // Each of the 19 models appears twice: first in Explicit block, second in Implicit block.
    const parsed: [string, number[]][] = [];
    for (const line of lines) {
      const m = line.match(
        /^\s*(?:(?:Explicitly|Implicitly) Recency-Seeking Queries\s+)?([A-Za-z][A-Za-z0-9.\- ()_]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      parsed.push([raw, m.slice(2, 10).map(Number)]);
    }
    if (parsed.length !== 38) {
      // Fallback split by Explicit/Implicit count check
      throw new Error('FRESCO Table 1 parse incomplete: ' + parsed.length);
    }
    const expMap = new Map<string, number[]>(parsed.slice(0, 19));
    const impMap = new Map<string, number[]>(parsed.slice(19, 38));

    const rows: LeaderboardRow[] = [];
    for (const [raw, exp] of expMap) {
      const imp = impMap.get(raw);
      if (!imp) continue;
      // Columns: MAP(0), MRR@5(1), MRR@10(2), nDCG@5(3), nDCG@10(4), Hit@5(5), Hit@10(6), Obsolete%(7)
      const metrics = {
        explicitMap: exp[0],
        implicitMap: imp[0],
        mrr10: round((exp[2] + imp[2]) / 2, 2),
        ndcg10: round((exp[4] + imp[4]) / 2, 2),
        hitRate10: round((exp[6] + imp[6]) / 2, 2),
        obsoleteRatio: round((exp[7] + imp[7]) / 2, 2),
      };
      const score = round((exp[0] + imp[0]) / 2, 2);
      if (/^RankGPT\(gpt-3\.5\)$/i.test(raw)) {
        rows.push({ model: guardSnapshot('GPT-3.5-Turbo'), harness: 'RankGPT', score, metrics });
      } else if (/^RankGPT\(gpt-4o\)$/i.test(raw)) {
        rows.push({ model: guardSnapshot('GPT-4o'), harness: 'RankGPT', score, metrics });
      } else {
        rows.push({ model: guardSnapshot(MODEL_MAP[raw] ?? raw), score, metrics });
      }
    }
    if (rows.length < 19) throw new Error('FRESCO merged rows incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
