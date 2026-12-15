import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.955.pdf';

const MODEL_MAP: Record<string, string> = {
  'CLIP-ViT-L/14': 'CLIP ViT-L/14',
  'Qwen3-VL-Emb-2B': 'Qwen3-VL-Embedding-2B',
  'Qwen3-VL-Emb-8B': 'Qwen3-VL-Embedding-8B',
  'GME-2B': 'GME-Qwen2-VL-2B-Instruct',
  'GME-7B': 'GME-Qwen2-VL-7B-Instruct',
  'Jina-V4': 'jina-embeddings-v4',
};

const board: Leaderboard = {
  benchmark: 'snapbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.955/',
  feed: FEED,
  terms: 'Table 2 from the SnapBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall multimodal retrieval Recall@1 (%) across clean, text-corrupted, and image-corrupted queries on SnapBench (Table 2), with clean and per-corruption-group means in parts.',
  parts: {
    clean: { name: 'Clean Recall@1', unit: '%' },
    textCorrupt: { name: 'Text Corruption Mean', unit: '%' },
    imgDegrade: { name: 'Image Degrade Mean', unit: '%' },
    imgTransform: { name: 'Image Transform Mean', unit: '%' },
    imgRemove: { name: 'Image Remove Mean', unit: '%' },
    imgAdd: { name: 'Image Add Mean', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Text Corruption\s+Image Corruption[\s\S]{0,600}?Dual-Encoder/, /Table 2:\s*Main results on SnapBench/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\-/]{2,22})\s{2,}((?:\d+\.\d\s+){16}\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m[2].trim().split(/\s+/).map(Number);
      if (v.length !== 17) continue;
      const avg3 = (a: number, b: number, c: number) => round((a + b + c) / 3, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: v[16],
        metrics: {
          clean: v[0],
          textCorrupt: avg3(v[1], v[2], v[3]),
          imgDegrade: avg3(v[4], v[5], v[6]),
          imgTransform: avg3(v[7], v[8], v[9]),
          imgRemove: avg3(v[10], v[11], v[12]),
          imgAdd: avg3(v[13], v[14], v[15]),
        },
      });
    }
    if (rows.length < 16) throw new Error(`SnapBench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
