import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.21915';

// Note: bare Qwen3-VL (2B/4B/8B/32B) omit Instruct vs Thinking in the paper and remain guarded.
const MODEL_MAP: Record<string, string> = {
  'InternVL3 (2B)': 'InternVL3-2B',
  'InternVL3 (8B)': 'InternVL3-8B',
  'InternVL3.5 (2B)': 'InternVL3.5-2B',
  'InternVL3.5 (4B)': 'InternVL3.5-4B',
  'InternVL3.5 (8B)': 'InternVL3.5-8B',
  'InternVL3.5 (14B)': 'InternVL3.5-14B',
  'InternVL3.5 (38B)': 'InternVL3.5-38B',
  'LLaVA-Next-Video (7B)': 'LLaVA-NeXT-Video-7B',
  'MiniCPM-V-4.5 (7B)': 'MiniCPM-V-4.5',
  'mPLUG-Owl3 (7B)': 'mPLUG-Owl3-7B',
  'VideoLLaMA3 (7B)': 'VideoLLaMA3-7B',
  'Qwen2.5-VL (3B)': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL (7B)': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL (32B)': 'Qwen2.5-VL-32B-Instruct',
  'Qwen3-VL (2B)': 'Qwen3-VL-2B',
  'Qwen3-VL (4B)': 'Qwen3-VL-4B',
  'Qwen3-VL (8B)': 'Qwen3-VL-8B',
  'Qwen3-VL (32B)': 'Qwen3-VL-32B',
  'Claude-Sonnet-4.5': 'Claude Sonnet 4.5',
};

const PART_KEYS = ['ugc', 'aigc', 'rgc', 'comp', 'game', 'form', 'style', 'affect', 'sc', 'mc', 'tf', 'oe'] as const;

export default {
  benchmark: 'videoaesbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VideoAesBench (arXiv:${ARXIV}, CC BY-NC-ND 4.0) HTML Table 3.`,
  headline: 'VideoAesBench overall video aesthetic quality perception accuracy (%) across five video sources, three aesthetic dimensions, and four question formats from Table 3.',
  parts: {
    ugc: { name: 'UGC', group: 'Video Source' },
    aigc: { name: 'AIGC', group: 'Video Source' },
    rgc: { name: 'RGC', group: 'Video Source' },
    comp: { name: 'Compression', group: 'Video Source' },
    game: { name: 'Game', group: 'Video Source' },
    form: { name: 'Visual Form', group: 'Dimension' },
    style: { name: 'Visual Style', group: 'Dimension' },
    affect: { name: 'Visual Affectiveness', group: 'Dimension' },
    sc: { name: 'Single Choice', group: 'Question Type' },
    mc: { name: 'Multiple Choice', group: 'Question Type' },
    tf: { name: 'True or False', group: 'Question Type' },
    oe: { name: 'Open-ended', group: 'Question Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /VideoAesBench/i.test(x.caption));
    if (!t) throw new Error('videoaesbench: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source MLLMs$/i.test(heading)) open = true;
        else if (/^Closed-source MLLMs$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Random guess|MLLMs$/i.test(raw)) continue;
      const overall = firstNum(r[13]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
      }
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`videoaesbench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
