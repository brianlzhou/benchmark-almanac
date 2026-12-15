import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09507';

// Exact snapshots and full model IDs explicitly stated in Section 4 of the paper:
// GPT-5 (2025-08-17), o3 (2025-04-16), ChatGPT-4o-latest (2025-01-29), Claude-3-7-Sonnet-thinking,
// Gemini-2.5-pro (2025-05-06), Qwen-2.5-VL-*-Instruct, Kimi-VL-A3B-thinking-2506.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemini-2.5-pro': { model: 'Gemini 2.5 Pro (May 2025)' },
  'gpt-4o': { model: 'GPT-4o (Jan 2025)' },
  'gpt-5': { model: 'GPT-5' },
  'grok-4': { model: 'Grok-4' },
  'claude-3-7-sonnet-thinking': { model: 'Claude 3.7 Sonnet', setting: 'Thinking' },
  'Qwen-2.5-VL-72B': { model: 'Qwen2.5-VL-72B-Instruct' },
  'Qwen-2.5-VL-32B': { model: 'Qwen2.5-VL-32B-Instruct' },
  'Qwen-2.5-VL-7B': { model: 'Qwen2.5-VL-7B-Instruct' },
  'Qwen-2.5-VL-3B': { model: 'Qwen2.5-VL-3B-Instruct' },
  'GLM-4.5v-108B': { model: 'GLM-4.5V' },
  'Gemma-3-27B': { model: 'Gemma-3-27B-IT' },
  'InternVL-3.5-38B': { model: 'InternVL3.5-38B' },
  'InternVL-3.5-30B-A3B': { model: 'InternVL3.5-30B-A3B' },
  'InternVL-3.5-14B': { model: 'InternVL3.5-14B' },
  'InternVL-3.5-1B': { model: 'InternVL3.5-1B' },
  'InternVL-3-78B': { model: 'InternVL3-78B' },
  'InternVL-3-38B': { model: 'InternVL3-38B' },
  'Ovis-2.5-9B': { model: 'Ovis2.5-9B' },
  'Ovis-2-34B': { model: 'Ovis2-34B' },
  'DeepSeek-vl2-27B': { model: 'DeepSeek-VL2' },
  'DeepSeek-vl2-small-16B': { model: 'DeepSeek-VL2-Small' },
  'DeepSeek-vl2-tiny-3B': { model: 'DeepSeek-VL2-Tiny' },
  'Kimi-VL-30B-A3B-thinking': { model: 'Kimi-VL-A3B-Thinking-2506' },
  'RoboBrain-2-32B': { model: 'RoboBrain2.0-32B' },
  'RoboBrain-2-7B': { model: 'RoboBrain2.0-7B' },
  'RoboBrain-2-3B': { model: 'RoboBrain2.0-3B' },
  'PaliGemma-3B': { model: 'PaliGemma-3B (variant unspecified)' },
  'Phi-3-Vision-4B': { model: 'Phi-3-vision-128k-instruct' },
  'Qwen-2-VL-2B': { model: 'Qwen2-VL-2B-Instruct' },
};

export default {
  benchmark: 'phystoolbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PhysToolBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Overall VQA accuracy (%) across over 1,000 physical tool comprehension questions on PhysToolBench from Table 1, with all five difficulty levels and four scene categories in parts.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    m1: { name: 'Medium M1', group: 'Difficulty' },
    m2: { name: 'Medium M2', group: 'Difficulty' },
    m3: { name: 'Medium M3', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    professional: { name: 'Professional', group: 'Scene' },
    industrial: { name: 'Industrial', group: 'Scene' },
    outdoor: { name: 'Outdoor', group: 'Scene' },
    daily: { name: 'Daily', group: 'Scene' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /PhysToolBench/i.test(x.caption),
    );
    if (!t) throw new Error('phystoolbench: Table 1 not found');

    const partKeys = [
      'easy',
      'm1',
      'm2',
      'm3',
      'hard',
      'professional',
      'industrial',
      'outdoor',
      'daily',
    ] as const;

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'General-Purpose Open-Source MLLMs:') { open = true; continue; }
      if (groupLabel === 'General-Purpose Proprietary MLLMs:') { open = false; continue; }
      if (groupLabel === 'Embodied-Specified MLLMs:') { open = undefined; continue; }
      if (groupLabel === 'MLLM backbones in VLAs:') { open = undefined; continue; }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:human|general-purpose|embodied-specified|mllm backbones)/i.test(raw)) continue;

      const overall = firstNum(r[10]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }

      const mapped = MODEL_MAP[raw];
      const model = guardSnapshot(mapped ? mapped.model : raw);
      const row: LeaderboardRow = {
        model,
        ...(open !== undefined ? { open } : {}),
        score: round(overall, 2),
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 30) throw new Error(`phystoolbench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
