import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09510';

// Exact checkpoints from Table 5; T2T and T2I paradigms use Qwen2-VL-2B-Instruct for image captioning (Appendix E.1).
const MODEL_MAP: Record<string, string> = {
  'BGE-M3': 'BAAI/bge-m3',
  'NV-Embed-v2': 'nvidia/NV-Embed-v2',
  'Qwen3-Embedding': 'Qwen3-Embedding-8B',
  'EVA-CLIP': 'EVA02-CLIP-L-14',
  'SigLIP': 'google/siglip-large-patch16-256',
  'OpenCLIP': 'OpenCLIP-ViT-g-14',
  'JinaCLIP': 'jina-clip-v2',
  'VISTA': 'BAAI/bge-visualized-m3',
  'VLM2Vec': 'VLM2Vec-Full',
  'GME-Qwen2-VL': 'gme-Qwen2-VL-7B-Instruct',
  'Ops-MM-Embedding': 'Ops-MM-embedding-v1-7B',
  'ColPali': 'colpali-v1.3',
};

const PARTS = [
  ['art', 'Art', 'Knowledge'],
  ['medicine', 'Medicine', 'Knowledge'],
  ['science', 'Science', 'Knowledge'],
  ['humanities', 'Humanities', 'Knowledge'],
  ['math', 'Math', 'Theorem'],
  ['physics', 'Physics', 'Theorem'],
  ['engineering', 'Engineering', 'Theorem'],
  ['business', 'Business', 'Theorem'],
  ['negation', 'Negation', 'Contradiction'],
  ['design', 'Design', 'Contradiction'],
  ['traffic', 'Traffic', 'Contradiction'],
] as const;

export default {
  benchmark: 'mrmr',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MRMR (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline: 'MRMR average retrieval score across 11 multimodal subtasks (nDCG@10 on 10 tasks and Hit@1 on Negation) from Table 3, with per-subtask scores in parts. T2T and T2I setups pair each retriever with Qwen2-VL-2B-Instruct captions.',
  parts: Object.fromEntries(PARTS.map(([k, name, group]) => [k, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /performance of retrieval models on MRMR/i.test(x.caption),
    );
    if (!t) throw new Error('mrmr: Table 3 not found');

    let setting = '';
    let usesCaptioner = false;
    const rows: LeaderboardRow[] = [];

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      if (/Text Models with Image Caption/i.test(raw)) {
        setting = 'T2T (Image Caption)';
        usesCaptioner = true;
        continue;
      }
      if (/Two-Stream Models/i.test(raw)) {
        setting = 'IT2IT (Vector Fusion)';
        usesCaptioner = false;
        continue;
      }
      if (/Merged Image/i.test(raw)) {
        setting = 'IT2IT (Merged Image)';
        usesCaptioner = false;
        continue;
      }
      if (/Document as Image/i.test(raw)) {
        setting = 'T2I (Document as Image)';
        usesCaptioner = true;
        continue;
      }

      const avg = firstNum(r[12]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      PARTS.forEach(([key], idx) => {
        const v = firstNum(r[idx + 1]);
        if (v !== undefined) metrics[key] = round(v, 1);
      });

      const mapped = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const row: LeaderboardRow = {
        model: mapped,
        score: round(avg, 1),
        metrics,
      };
      if (setting) row.setting = setting;
      if (usesCaptioner) row.models = [mapped, 'Qwen2-VL-2B-Instruct'];
      rows.push(row);
    }

    if (rows.length < 15) throw new Error(`mrmr: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
