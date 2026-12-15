import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.54.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.22215';

export default {
  benchmark: 'vimdoc',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from ViMDoc (ACL Anthology 2026.findings-acl.54, Table 3), licensed under CC BY 4.0.',
  headline:
    'Page-level Recall@1 (%) on the proposed ViMDoc benchmark from Table 3, paired with Recall@3 (%) and per-query retrieval compute in billions of FLOPs. Table 9 specifies BAAI/bge-m3 (reported in its primary multi-vector configuration), nvidia/NV-Embed-v2, Alibaba-NLP/gme-Qwen2-VL-2B-Instruct, vidore/colqwen2-v1.0, and vidore/colqwen2.5-v0.1, and HEAVEN is reported in its full two-stage configuration.',
  parts: {
    recall_at_3: { name: 'Recall@3', unit: '%', better: 'higher' },
  },
  stats: {
    flops: {
      name: 'Per-Query FLOPs',
      unit: 'billions',
      better: 'lower',
      note: 'Retrieval computation cost per query in billions of floating-point operations.',
    },
  },
  aliases: {
    'BGE-M3': 'bge-m3',
    'NV-Embed-V2': 'nv-embed-v2',
    GME: 'gme-qwen2-vl-2b-instruct',
    ColQwen2: 'colqwen2',
    'ColQwen2.5': 'colqwen2-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /V\s*I\s*MD\s*OC\s*\(Proposed\)/i,
      /Table 3:\s*Efficiency–accuracy comparison/i,
      4500,
    );
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      if (/\(vs\./i.test(line)) continue;
      const m = line.match(
        /^\s*(?:Single-Vector\s+|Multi-Vector\s+)?(BGE-M3 \(dense\)|BGE-M3 \(multi\)|NV-Embed-V2|VisRAG|GME|DSE|HEAVEN \(only Stage 1\)|ColPali|ColQwen2\.5|ColQwen2|HEAVEN)(?:\s+[^\d\s]+)?\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{3})\s+/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const r1 = Number(m[2]);
      const r3 = Number(m[3]);
      const flops = Number(m[4]);
      if (rawName === 'BGE-M3 (dense)' || rawName === 'HEAVEN (only Stage 1)') continue;
      const model = rawName === 'BGE-M3 (multi)' ? 'BGE-M3' : rawName;
      rows.push({ model, score: r1, metrics: { recall_at_3: r3, flops } });
    }

    if (rows.length !== 9) {
      throw new Error(`vimdoc: expected 9 model rows in Table 3, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
