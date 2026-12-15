import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.18621';

// Section 5.1 explicitly states CrossViewer is instantiated on Qwen3-VL-8B-Instruct and
// compares it against the same-backbone Qwen3-VL-8B baseline in Table 3.
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-VL-8B$/i.test(s)) return 'Qwen3-VL-8B-Instruct';
  if (/^CrossViewer\s*\(ours\)$/i.test(s)) return 'CrossViewer';
  return s;
}

export default {
  benchmark: 'crossviewbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CrossViewBench (arXiv:${ARXIV}) HTML Table 3 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall accuracy (%) on 17K scene-disjoint multi-view reasoning questions from Table 3, with Cross-View Correspondence, Visibility and Occlusion, Geometric, and Physical category accuracies in parts.',
  aliases: {
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'GPT-5.2': 'gpt-5-2',
    'Grok-4-Fast': 'grok-4-fast',
    'Qwen3.5-397B': 'qwen3-5-397b-a17b',
    'Qwen3.5-35B': 'qwen3-5-35b-a3b',
    'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'InternVL2.5-38B': 'internvl2-5-38b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'LLaVA-Video-Qwen2-72B': 'llava-video-72b-qwen2',
    'InternVL2.5-78B': 'internvl2-5-78b',
    'LLaVA-OneVision-Qwen2-72B': 'llava-onevision-72b',
    'DeepSeek-VL2': 'deepseek-vl2',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'InternVL2.5-4B': 'internvl2-5-4b',
    'InternVL2.5-2B': 'internvl2-5-2b',
  },
  parts: {
    corr: { name: 'Cross-View Correspondence' },
    visOcc: { name: 'Visibility and Occlusion' },
    geometric: { name: 'Geometric Reasoning' },
    physical: { name: 'Physical Reasoning' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /CrossViewBench/i.test(x.caption),
    );
    if (!t) throw new Error('crossviewbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/^Open-source Models$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Proprietary Models$/i.test(raw)) {
        open = undefined;
        continue;
      }
      // The authors compare CrossViewer separately against the 15 reference models.
      if (/^CrossViewer\b/i.test(raw)) open = undefined;
      if (!raw || /^HumanBase$/i.test(raw) || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['corr', 2], ['visOcc', 3], ['geometric', 4], ['physical', 5],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      rows.push({
        model: normalizeModel(raw), ...(open !== undefined ? { open } : {}),
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 16) throw new Error(`crossviewbench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
