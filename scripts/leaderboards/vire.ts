// ViRE evaluates Vietnamese information retrieval across 6 domains and 10 datasets under a unified protocol.
// Tables 2, 3, and 4 report P@1, R@10, MRR@10, nDCG@10, and R@20 (%) for 16 standalone neural retrievers (dense,
// ColBERT, SPLADE) across all 10 datasets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  pdfText,
  round,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-eacl.110.pdf';

const MODEL_ALIASES: Record<string, string> = {
  ColBERT: 'colbertv2.0',
  SPLADE: 'splade-v3',
};

const T2_KEYS = ['educoqa', 'virhe4qa', 'csconda'] as const;
const T3_KEYS = ['alqac', 'zalolegalqa', 'vinewsqa', 'vimedaqa'] as const;
const T4_KEYS = ['vlogqa', 'vire4mrc', 'uitViquad'] as const;

interface TableStats {
  ndcg: Record<string, number>;
  p1: number[];
  r10: number[];
  mrr10: number[];
  r20: number[];
}

function parseVireTable(section: string, keys: readonly string[]): Map<string, TableStats> {
  const expectedNums = keys.length * 5;
  const out = new Map<string, TableStats>();
  let currentModel: string | null = null;
  for (const rawLine of section.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    // Standalone neural rows (ColBERT, SPLADE)
    const direct = line.match(/^(ColBERT|SPLADE)\s+((?:\d+\.\d+\s+){14,19}\d+\.\d+)$/);
    if (direct) {
      const nums = direct[2].trim().split(/\s+/).map(Number);
      if (nums.length === expectedNums) {
        const name = MODEL_ALIASES[direct[1]] ?? direct[1];
        const entry: TableStats = { ndcg: {}, p1: [], r10: [], mrr10: [], r20: [] };
        keys.forEach((k, i) => {
          entry.p1.push(nums[i * 5]);
          entry.r10.push(nums[i * 5 + 1]);
          entry.mrr10.push(nums[i * 5 + 2]);
          entry.ndcg[k] = nums[i * 5 + 3];
          entry.r20.push(nums[i * 5 + 4]);
        });
        out.set(name, entry);
      }
      currentModel = null;
      continue;
    }
    // Dense row under current model header
    const dense = line.match(/^Dense\s+((?:\d+\.\d+\s+){14,19}\d+\.\d+)$/);
    if (dense && currentModel) {
      const nums = dense[1].trim().split(/\s+/).map(Number);
      if (nums.length === expectedNums) {
        const entry: TableStats = { ndcg: {}, p1: [], r10: [], mrr10: [], r20: [] };
        keys.forEach((k, i) => {
          entry.p1.push(nums[i * 5]);
          entry.r10.push(nums[i * 5 + 1]);
          entry.mrr10.push(nums[i * 5 + 2]);
          entry.ndcg[k] = nums[i * 5 + 3];
          entry.r20.push(nums[i * 5 + 4]);
        });
        out.set(currentModel, entry);
      }
      continue;
    }
    // Model header lines (no trailing numbers, contains "/" or "text-embedding")
    if (/^(?:text-embedding-3-large|[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)$/.test(line)) {
      currentModel = cleanCell(line);
    }
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'vire',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.110/',
  feed: FEED,
  terms: 'Tables 2, 3, and 4 from the ViRE Findings of EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Tables 2 to 4 report per-dataset retrieval metrics without an overall numeric average, so the headline is the unweighted mean standalone nDCG@10 across all 10 datasets.',
  parts: {
    educoqa: { name: 'EduCoQA (Education)', unit: 'score' },
    virhe4qa: { name: 'ViRHE4QA (Education)', unit: 'score' },
    csconda: { name: 'CSConDa (Customer Support)', unit: 'score' },
    alqac: { name: 'ALQAC (Legal)', unit: 'score' },
    zalolegalqa: { name: 'ZaloLegalQA (Legal)', unit: 'score' },
    vinewsqa: { name: 'ViNewsQA (Healthcare)', unit: 'score' },
    vimedaqa: { name: 'ViMedAQA (Healthcare)', unit: 'score' },
    vlogqa: { name: 'VlogQA (Lifestyle & Reviews)', unit: 'score' },
    vire4mrc: { name: 'ViRe4MRC (Lifestyle & Reviews)', unit: 'score' },
    uitViquad: { name: 'UIT-ViQuAD (Open Knowledge)', unit: 'score' },
  },
  stats: {
    meanP1: { name: 'Mean P@1', unit: 'score', better: 'higher' },
    meanR10: { name: 'Mean R@10', unit: 'score', better: 'higher' },
    meanMrr10: { name: 'Mean MRR@10', unit: 'score', better: 'higher' },
    meanR20: { name: 'Mean R@20', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec2 = sliceBetween(text, /Table 2:\s*Retrieval results on Education/, /4\.4\s+Results and Analysis/, 12000);
    const sec3 = sliceBetween(text, /Table 3:\s*Retrieval results on Legal/, /pendix E\. Evaluation uses/, 16000);
    const sec4 = sliceBetween(text, /Table 4:\s*Retrieval results on Lifestyle/, /I8\.\s+Zero-shot learned-sparse/, 14000);

    const m2 = parseVireTable(sec2, T2_KEYS);
    const m3 = parseVireTable(sec3, T3_KEYS);
    const m4 = parseVireTable(sec4, T4_KEYS);

    const rows: LeaderboardRow[] = [];
    for (const [model, s2] of m2.entries()) {
      const s3 = m3.get(model);
      const s4 = m4.get(model);
      if (!s3 || !s4) continue;
      const ndcg = { ...s2.ndcg, ...s3.ndcg, ...s4.ndcg };
      const allNdcg = Object.values(ndcg);
      const p1 = [...s2.p1, ...s3.p1, ...s4.p1];
      const r10 = [...s2.r10, ...s3.r10, ...s4.r10];
      const mrr10 = [...s2.mrr10, ...s3.mrr10, ...s4.mrr10];
      const r20 = [...s2.r20, ...s3.r20, ...s4.r20];
      const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
      rows.push({
        model,
        score: avg(allNdcg),
        metrics: {
          ...ndcg,
          meanP1: avg(p1),
          meanR10: avg(r10),
          meanMrr10: avg(mrr10),
          meanR20: avg(r20),
        },
      });
    }
    if (rows.length < 14) throw new Error(`vire: expected >= 14 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
