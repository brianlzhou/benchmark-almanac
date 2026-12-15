import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const SKIP_BASELINES = /^(?:BM25|SBERT)$/i;

const board: Leaderboard = {
  benchmark: 'exhibitionbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-industry.228/',
  feed: 'https://aclanthology.org/2026.emnlp-industry.228.pdf',
  terms: 'Table 3 from the ExhibitionBench paper in EMNLP 2026 Industry Track (CC BY 4.0).',
  headline: 'Unweighted mean across all three curatorial reasoning tasks (MEIP Hit@1, TES NDCG@10, and ECD Macro pairwise accuracy, scaled 0 to 100%) from Table 3.',
  harnesses: 'system',
  parts: {
    meipHit1: { name: 'MEIP Hit@1', group: 'Task', note: 'Museum Exhibition Item Prediction Hit@1 over 1,409 queries.' },
    tesNdcg10: { name: 'TES NDCG@10', group: 'Task', note: 'Theme-based Exhibition Selection NDCG@10 over 283 queries.' },
    ecdMacro: { name: 'ECD Macro Accuracy', group: 'Task', note: 'Exhibition Coherence Discrimination macro pairwise accuracy over 500 pairs.' },
  },
  stats: {
    meipMrr: { name: 'MEIP MRR', unit: '%', better: 'higher' },
    tesMrr: { name: 'TES MRR', unit: '%', better: 'higher' },
    ecdL1: { name: 'ECD Level 1', unit: '%', better: 'higher' },
    ecdL2: { name: 'ECD Level 2', unit: '%', better: 'higher' },
    ecdL3: { name: 'ECD Level 3', unit: '%', better: 'higher' },
    ecdL4: { name: 'ECD Level 4', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+MEIP\s+TES\s+ECD/, /Table\s+3:\s*Zero-shot results on all three tasks/, 6000);
    const rows = parsePdfRows(sec, { minNums: 9, maxNums: 9, skipRe: SKIP_BASELINES });
    const out: LeaderboardRow[] = [];
    for (const r of rows) {
      const label = cleanCell(r.label);
      const [hit1, meipMrr, ndcg10, tesMrr, l1, l2, l3, l4, macro] = r.nums;
      const metrics: Record<string, number> = {
        meipHit1: round(hit1 * 100, 1),
        tesNdcg10: round(ndcg10 * 100, 1),
        ecdMacro: round(macro * 100, 1),
        meipMrr: round(meipMrr * 100, 1),
        tesMrr: round(tesMrr * 100, 1),
        ecdL1: round(l1 * 100, 1),
        ecdL2: round(l2 * 100, 1),
        ecdL3: round(l3 * 100, 1),
        ecdL4: round(l4 * 100, 1),
      };
      const score = round(((hit1 + ndcg10 + macro) / 3) * 100, 2);
      if (/^RAG\+KG \(GPT-5\.2\)$/i.test(label)) {
        out.push({ model: 'GPT-5.2', harness: 'RAG+KG', score, metrics });
        continue;
      }
      out.push({ model: guardSnapshot(label), score, metrics });
    }
    if (out.length !== 27) throw new Error(`exhibitionbench: expected 27 LLM rows, got ${out.length}`);
    return out;
  },
};

export default board;
