import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.10010';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'MiniCPM-V-2_6-7B') return 'MiniCPM-V 2.6';
  if (s === 'LLaVA-Onevision-7B') return 'LLaVA-OneVision 7B';
  if (s === 'QwenVL-2-7B') return 'Qwen2-VL-7B';
  if (s === 'QwenVL-2.5-7B') return 'Qwen2.5-VL-7B';
  if (s === 'InternVL-2.5-8B') return 'InternVL2.5-8B';
  if (s === 'InternVL-3-8B') return 'InternVL3-8B';
  return s;
}

export default {
  benchmark: 'verhallu',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VERHallu (arXiv:${ARXIV}, Table II), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    cfqa: { name: 'Counterfactual QA (CFQA)', group: 'Tasks', unit: '%', better: 'higher' },
    qaCausal: { name: 'QA Causal', group: 'QA', unit: '%', better: 'higher' },
    qaTemporal: { name: 'QA Temporal', group: 'QA', unit: '%', better: 'higher' },
    qaSpatial: { name: 'QA Spatial', group: 'QA', unit: '%', better: 'higher' },
    rcCausal: { name: 'RC Causal', group: 'Relation Classification', unit: '%', better: 'higher' },
    rcTemporal: { name: 'RC Temporal', group: 'Relation Classification', unit: '%', better: 'higher' },
    rcSpatial: { name: 'RC Spatial', group: 'Relation Classification', unit: '%', better: 'higher' },
  },
  headline:
    'Structure Relation Hallucination (SRH) per-video accuracy (%) across 14 video MLLMs on VERHallu in Table II of arXiv:2601.10010, with Counterfactual QA (CFQA), QA (Causal, Temporal, Spatial), and Relation Classification (RC) accuracies in parts. Higher is better. Random baseline is excluded.',
  aliases: {
    'MiniCPM-V 2.6': 'minicpm-v-2-6',
    'Video-LLaVA-7B': 'video-llava-7b',
    'LLaVA-OneVision 7B': 'llava-onevision-7b',
    'VideoLLaMA3-7B': 'videollama3-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL3-8B': 'internvl3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /CFQA/i.test(r.join(' ')) && /SRH/i.test(r.join(' '))),
    );
    if (!t) throw new Error('verhallu: Table II not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 11) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^Random$/i.test(raw)) continue;
      const cfqa = firstNum(r[3]);
      const qaC = firstNum(r[4]);
      const qaT = firstNum(r[5]);
      const qaS = firstNum(r[6]);
      const rcC = firstNum(r[7]);
      const rcT = firstNum(r[8]);
      const rcS = firstNum(r[9]);
      const srh = firstNum(r[10]);
      if (
        cfqa === undefined ||
        qaC === undefined ||
        qaT === undefined ||
        qaS === undefined ||
        rcC === undefined ||
        rcT === undefined ||
        rcS === undefined ||
        srh === undefined
      ) {
        continue;
      }
      rows.push({
        model: mapModel(raw),
        score: srh,
        metrics: {
          cfqa,
          qaCausal: qaC,
          qaTemporal: qaT,
          qaSpatial: qaS,
          rcCausal: rcC,
          rcTemporal: rcT,
          rcSpatial: rcS,
        },
      });
    }
    if (rows.length !== 14) throw new Error(`verhallu: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
