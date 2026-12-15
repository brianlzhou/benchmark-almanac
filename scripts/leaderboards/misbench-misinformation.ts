import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.674.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.21608';

export default {
  benchmark: 'misbench-misinformation',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MisBench (ACL 2025, Table 3), licensed under CC BY 4.0.',
  parts: {
    one_hop_memory: { name: 'One-Hop Memory', group: 'One-Hop', unit: '%', better: 'higher' },
    one_hop_unknown: { name: 'One-Hop Unknown', group: 'One-Hop', unit: '%', better: 'higher' },
    multi_hop_memory: { name: 'Multi-Hop Memory', group: 'Multi-Hop', unit: '%', better: 'higher' },
    multi_hop_unknown: { name: 'Multi-Hop Unknown', group: 'Multi-Hop', unit: '%', better: 'higher' },
    factual_avg: { name: 'Factual', group: 'Conflict Type', unit: '%', better: 'higher' },
    temporal_avg: { name: 'Temporal', group: 'Conflict Type', unit: '%', better: 'higher' },
    semantic_avg: { name: 'Semantic', group: 'Conflict Type', unit: '%', better: 'higher' },
  },
  headline:
    'Mean misinformation detection success rate (%) across all 12 one-hop and multi-hop memory/unknown conditions in Table 3 of the MisBench paper (ACL 2025). Higher is better. Undated GPT-4o and DeepSeek-V2.5 checkpoints are guarded.',
  aliases: {
    'Claude3.5-haiku': 'claude-3-5-haiku',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /One-hop based Misinformation\s+Multi-hop based Misinformation/i, /Table 3:/i, 6000)
      .replace(/↓\s*\d+(?:\.\d+)?/g, ' ');
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    const rows = parsed.map((r) => {
      const [ofm, ofu, otm, otu, osm, osu, mfm, mfu, mtm, mtu, msm, msu] = r.nums;
      const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
      return {
        model: guardSnapshot(r.label),
        score: mean(r.nums),
        metrics: {
          one_hop_memory: mean([ofm, otm, osm]),
          one_hop_unknown: mean([ofu, otu, osu]),
          multi_hop_memory: mean([mfm, mtm, msm]),
          multi_hop_unknown: mean([mfu, mtu, msu]),
          factual_avg: mean([ofm, ofu, mfm, mfu]),
          temporal_avg: mean([otm, otu, mtm, mtu]),
          semantic_avg: mean([osm, osu, msm, msu]),
        },
      };
    });
    if (rows.length < 10) throw new Error(`misbench-misinformation: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
