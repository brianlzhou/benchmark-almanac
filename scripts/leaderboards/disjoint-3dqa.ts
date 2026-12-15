import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.816.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.24257';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen\s*2\.5-72B$/i.test(s)) return 'Qwen2.5-VL-72B';
  if (/^LLaVa-NeXT-Video\s*7B$/i.test(s)) return 'LLaVA-NeXT-Video-7B';
  if (/^LLaVA-Video\s*7B$/i.test(s)) return 'LLaVA-Video-7B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'disjoint-3dqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Disjoint-3DQA (ACL Anthology 2025.emnlp-main.816, Figures 3a and 4a), licensed under CC BY 4.0.',
  headline:
    'Normalized LLM-Match accuracy (%) in the canonical Marked visual-grounding setting from Figure 3a, with Unmarked accuracy and Figure 4a sparse 3D cue scores (text trajectory and BEV sub-trajectory) reported as stats. Section 1 and Section 4 confirm Qwen 2.5-72B denotes Qwen2.5-VL-72B, and undated GPT-4o is guarded.',
  aliases: {
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-38B': 'internvl3-38b',
  },
  stats: {
    unmarked: {
      name: 'Unmarked Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Normalized LLM-Match accuracy without visual object highlighting (Figure 3a).',
    },
    trajectory3d: {
      name: '3D Text Trajectory Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Normalized LLM-Match accuracy when augmented with textual 3D camera trajectories (Figure 4a).',
    },
    bev3d: {
      name: 'BEV Sub-Trajectory Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Normalized LLM-Match accuracy when augmented with top-down bird-eye-view sub-trajectory maps (Figure 4a).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);

    // Figure 3a: Unmarked, Marked, Delta
    const sec3a = sliceBetween(
      text,
      /Model\s+Unmarked\s+Marked\s+∆/i,
      /\(a\)\s*Normalized\s+LLM-Match/i,
      2500,
    );
    const rows3a = parsePdfRows(sec3a, {
      minNums: 2,
      maxNums: 3,
      skipRe: /^(?:Closed-Source|Open-Source|Human\s+Performance)/i,
    });

    // Figure 4a: Sparse 3D Context (Qwen 2.5-72B, GPT-4o)
    const sec4a = sliceBetween(
      text,
      /Modality\s+Input\s+Type\s+Qwen\s+2\.5-72B\s+GPT-4o/i,
      /\(3\)\s*Full\s+3D\s+Context/i,
      2000,
    );
    const sparseByModel = new Map<string, { trajectory3d?: number; bev3d?: number }>();
    for (const line of sec4a.split(/\r?\n/)) {
      const tm = line.match(/3D\s+Trajectory\s*\(Text\)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/i);
      if (tm) {
        const q = sparseByModel.get('Qwen2.5-VL-72B') ?? {};
        q.trajectory3d = Number(tm[1]);
        sparseByModel.set('Qwen2.5-VL-72B', q);
        const g = sparseByModel.get(guardSnapshot('GPT-4o')) ?? {};
        g.trajectory3d = Number(tm[2]);
        sparseByModel.set(guardSnapshot('GPT-4o'), g);
      }
      const bm = line.match(/BEV\s*\(A→B\s+Sub-Trajectory\s+Only\)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/i);
      if (bm) {
        const q = sparseByModel.get('Qwen2.5-VL-72B') ?? {};
        q.bev3d = Number(bm[1]);
        sparseByModel.set('Qwen2.5-VL-72B', q);
        const g = sparseByModel.get(guardSnapshot('GPT-4o')) ?? {};
        g.bev3d = Number(bm[2]);
        sparseByModel.set(guardSnapshot('GPT-4o'), g);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of rows3a) {
      if (r.nums.length < 2 || !Number.isFinite(r.nums[0]) || !Number.isFinite(r.nums[1])) continue;
      const model = normalizeModel(r.label);
      const metrics: Record<string, number> = { unmarked: r.nums[0] };
      const extra = sparseByModel.get(model);
      if (extra?.trajectory3d !== undefined) metrics.trajectory3d = extra.trajectory3d;
      if (extra?.bev3d !== undefined) metrics.bev3d = extra.bev3d;
      rows.push({
        model,
        score: r.nums[1],
        metrics,
      });
    }

    if (rows.length !== 6) {
      throw new Error(`disjoint-3dqa: expected 6 VLM rows from Figure 3a, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
