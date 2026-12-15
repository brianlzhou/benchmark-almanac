// DocSplit evaluates multimodal LLMs on multi-page document packet boundary detection, type
// classification, and page ordering across five benchmark variants (Mono-Seq, Mono-Rand, Poly-Seq,
// Poly-Int, Poly-Rand). Table 2 reports Clustering, Ordering, unified Packet score, and classical
// exact-match metrics across all five variants for 5 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-industry.12.pdf';

const SPLIT_KEYS = ['monoSeq', 'monoRand', 'polySeq', 'polyInt', 'polyRand'] as const;

const board: Leaderboard = {
  benchmark: 'docsplit',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-industry.12/',
  feed: FEED,
  terms: 'Table 2 from the DocSplit ACL 2026 Industry Track paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of the unified Packet score across all five DocSplit benchmark variants.',
  parts: {
    monoSeq: { name: 'DocSplit-Mono-Seq', unit: 'score', better: 'higher' },
    monoRand: { name: 'DocSplit-Mono-Rand', unit: 'score', better: 'higher' },
    polySeq: { name: 'DocSplit-Poly-Seq', unit: 'score', better: 'higher' },
    polyInt: { name: 'DocSplit-Poly-Int', unit: 'score', better: 'higher' },
    polyRand: { name: 'DocSplit-Poly-Rand', unit: 'score', better: 'higher' },
  },
  stats: {
    clustering: { name: 'Clustering score', unit: 'score', better: 'higher', note: 'Mean clustering component across all five DocSplit variants.' },
    ordering: { name: 'Ordering score', unit: 'score', better: 'higher', note: 'Mean Kendall-Tau ordering component across all five DocSplit variants.' },
    pageAcc: { name: 'Page classification accuracy', unit: 'score', better: 'higher' },
    pageSplitAcc: { name: 'Page+Split accuracy', unit: 'score', better: 'higher' },
    pageSplitOrderAcc: { name: 'Page+Split+Order accuracy', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Benchmark\s+Model\s+Clustering\s+Ordering\s+Packet/,
      /Table 2:\s*Experimental results of document packet splitting/,
      4000,
    );

    const parsed: { model: string; nums: number[] }[] = [];
    for (const line of section.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:DocSplit-(?:Mono|Poly)-(?:Seq|Rand|Int)\s+)?(Claude Haiku 4\.5|Claude Sonnet 4\.5|DeepSeek V3\.1|Gemma 3 27B|Qwen 3 VL 235B)\s+((?:\d+\.\d+\s*){6})$/,
      );
      if (!m) continue;
      const model = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 6) parsed.push({ model, nums });
    }

    if (parsed.length !== 25) throw new Error(`DocSplit: expected 25 rows (5 splits x 5 models) in Table 2, got ${parsed.length}`);

    const byModel = new Map<string, { splits: Record<string, number>; clust: number[]; ord: number[]; page: number[]; ps: number[]; pso: number[] }>();
    for (let i = 0; i < parsed.length; i++) {
      const splitKey = SPLIT_KEYS[Math.floor(i / 5)];
      const { model, nums } = parsed[i];
      const [clust, ord, packet, page, ps, pso] = nums;
      const entry = byModel.get(model) ?? { splits: {}, clust: [], ord: [], page: [], ps: [], pso: [] };
      entry.splits[splitKey] = round(packet, 4);
      entry.clust.push(clust);
      entry.ord.push(ord);
      entry.page.push(page);
      entry.ps.push(ps);
      entry.pso.push(pso);
      byModel.set(model, entry);
    }

    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 4);
    const rows: LeaderboardRow[] = [];
    for (const [modelName, entry] of byModel.entries()) {
      const splitVals = SPLIT_KEYS.map((k) => entry.splits[k]);
      rows.push({
        model: guardSnapshot(modelName),
        score: mean(splitVals),
        metrics: {
          ...entry.splits,
          clustering: mean(entry.clust),
          ordering: mean(entry.ord),
          pageAcc: mean(entry.page),
          pageSplitAcc: mean(entry.ps),
          pageSplitOrderAcc: mean(entry.pso),
        },
      });
    }

    return rows;
  },
};

export default board;
