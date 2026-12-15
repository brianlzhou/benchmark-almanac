import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.30653';

// InternVL3.5-8B Pretrained / Instruct / MPO are training-stage ablations distinct from the
// released InternVL3.5-8B row; keep them distinct so they never collide on internvl3-5-8b.
const MODEL_MAP: Record<string, string> = {
  'Qwen2-VL-2B': 'Qwen2-VL-2B-Instruct',
  'Qwen2-VL-7B': 'Qwen2-VL-7B-Instruct',
  'LLaVA-v1.6 (Mistral-7B)': 'llava-v1.6-mistral-7b',
  'LLaVA-Interleave (Qwen-7B)': 'LLaVA-NeXT-Interleave-7B',
  'LLaVA-Interleave (Qwen-7B-DPO)': 'LLaVA-NeXT-Interleave-7B-DPO',
  'LLaVA-OneVision (Qwen2-0.5B-SI)': 'LLaVA-OneVision-0.5B-SI',
  'LLaVA-OneVision (Qwen2-0.5B-OV)': 'LLaVA-OneVision-0.5B',
  'LLaVA-OneVision (Qwen2-7B-SI)': 'LLaVA-OneVision-7B-SI',
  'LLaVA-OneVision (Qwen2-7B-OV)': 'LLaVA-OneVision-7B',
  'LLaVA-OneVision (Qwen2-7B-OV-Chat)': 'LLaVA-OneVision-Qwen2-7B-OV-Chat',
  'InternVL3.5-8B Pretrained': 'InternVL3.5-8B (stage Pretrained)',
  'InternVL3.5-8B Instruct': 'InternVL3.5-8B (stage Instruct)',
  'InternVL3.5-8B MPO': 'InternVL3.5-8B (stage MPO)',
};

export default {
  benchmark: 'mioh',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIOH (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Overall accuracy (%) across existence, counting, attribute, and position tasks on MIOH from Table 2, with per-task averages in parts.',
  aliases: {
    'llava-v1.6-mistral-7b': 'llava-v1-6-mistral-7b',
    'LLaVA-NeXT-Interleave-7B': 'llava-next-interleave-qwen-7b',
    'LLaVA-NeXT-Interleave-7B-DPO': 'llava-next-interleave-qwen-7b-dpo',
    'LLaVA-OneVision-0.5B-SI': 'llava-onevision-0-5b-si',
    'LLaVA-OneVision-0.5B': 'llava-onevision-0-5b',
    'LLaVA-OneVision-7B-SI': 'llava-onevision-7b-si',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
  },
  parts: {
    existence: { name: 'Existence', group: 'Task' },
    counting: { name: 'Counting', group: 'Task' },
    attribute: { name: 'Attribute', group: 'Task' },
    position: { name: 'Position', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html).filter((x) => /Table 2\b/i.test(x.caption) && /MIOH/i.test(x.caption));
    if (tables.length < 2) throw new Error('mioh: expected two Table 2 halves');

    const [tTop, tBot] = tables;
    const ecByModel = new Map<string, { existence?: number; counting?: number }>();
    for (const r of tTop.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      ecByModel.set(raw, {
        existence: firstNum(r[5]),
        counting: firstNum(r[10]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tBot.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[11]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const ec = ecByModel.get(raw);
      if (ec?.existence !== undefined) metrics.existence = round(ec.existence, 1);
      if (ec?.counting !== undefined) metrics.counting = round(ec.counting, 1);
      const attr = firstNum(r[5]);
      if (attr !== undefined) metrics.attribute = round(attr, 1);
      const pos = firstNum(r[10]);
      if (pos !== undefined) metrics.position = round(pos, 1);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: round(overall, 1),
        metrics,
      });
    }

    if (rows.length < 28) throw new Error(`mioh: expected >=28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
