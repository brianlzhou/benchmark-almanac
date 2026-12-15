import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.568.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.12693';

export default {
  benchmark: 'sphere-vlm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from SPHERE (ACL 2025, 2025.acl-long.568, Tables 3 and 7), licensed under CC BY 4.0.',
  parts: {
    single_skill: { name: 'Single-Skill Avg', group: 'Category', unit: '%', better: 'higher' },
    multi_skill: { name: 'Multi-Skill Avg', group: 'Category', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning Avg', group: 'Category', unit: '%', better: 'higher' },
    pos: { name: 'Position', group: 'Single-Skill', unit: '%', better: 'higher' },
    count: { name: 'Counting', group: 'Single-Skill', unit: '%', better: 'higher' },
    dist: { name: 'Distance', group: 'Single-Skill', unit: '%', better: 'higher' },
    size: { name: 'Size', group: 'Single-Skill', unit: '%', better: 'higher' },
    pos_count: { name: 'Position + Counting', group: 'Multi-Skill', unit: '%', better: 'higher' },
    dist_count: { name: 'Distance + Counting', group: 'Multi-Skill', unit: '%', better: 'higher' },
    dist_size: { name: 'Distance + Size', group: 'Multi-Skill', unit: '%', better: 'higher' },
    occl: { name: 'Occlusion', group: 'Reasoning', unit: '%', better: 'higher' },
    manip: { name: 'Manipulation', group: 'Reasoning', unit: '%', better: 'higher' },
  },
  stats: {
    validity: { name: 'Overall Response Validity', unit: '%', better: 'higher' },
  },
  headline:
    'Overall spatial reasoning accuracy (%) across all nine SPHERE tasks from Table 3 (ACL 2025), with category and per-task accuracies in parts and overall response validity (%) from Table 7 in stats. Higher is better. Human and random baselines are omitted, and undated GPT-4o and Gemini 2.0 Flash snapshots are guarded.',
  aliases: {
    'Phi-3.5-Vision (4B)': 'phi-3-5-vision-instruct',
    'LLaVA-OneVision (7B)': 'llava-onevision-7b',
    'Qwen2-VL (7B)': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL (7B)': 'qwen2-5-vl-7b',
    'Janus-Pro (7B)': 'janus-pro-7b',
    'Idefics2 (8B)': 'idefics2-8b',
    'InternVL2.5 (8B)': 'internvl2-5-8b',
    'Llama-3.2-Vision (11B)': 'llama-3-2-11b',
    'Qwen2-VL (72B)': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL (72B)': 'qwen2-5-vl-72b',
    'Llama-3.2-Vision (90B)': 'llama-3-2-90b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(text, /Single-skill\s+Multi-skill\s+Reasoning\s*\n\s*Pos\.\s+Count\./i, /Table 3:/i, 6000);
    const sec7 = sliceBetween(text, /Single-skill\s+Multi-skill\s+Reasoning\s*\n\s*Pos\.\s+Count\..*?General purpose VLMs.*?99\.9/is, /Table 7:/i, 6000);

    const valMap = new Map<string, number>();
    for (const r of parsePdfRows(sec7, { minNums: 13, maxNums: 13 })) {
      valMap.set(guardSnapshot(r.label), r.nums[12]);
    }

    const parsed = parsePdfRows(sec3, {
      minNums: 13,
      maxNums: 13,
      skipRe: /^(?:Human|Random)\b/i,
    });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const model = guardSnapshot(r.label);
      const [pos, count, dist, size, singleAvg, pc, dc, ds, multiAvg, occl, manip, reasonAvg, overall] = r.nums;
      const metrics: Record<string, number> = {
        single_skill: singleAvg,
        multi_skill: multiAvg,
        reasoning: reasonAvg,
        pos,
        count,
        dist,
        size,
        pos_count: pc,
        dist_count: dc,
        dist_size: ds,
        occl,
        manip,
      };
      const v = valMap.get(model);
      if (v !== undefined) metrics.validity = v;
      rows.push({ model, score: overall, metrics });
    }
    if (rows.length !== 20) throw new Error(`sphere-vlm: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
