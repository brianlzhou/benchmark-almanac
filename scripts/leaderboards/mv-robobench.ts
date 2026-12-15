import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.19400';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude-3.5': { model: 'Claude 3.5 (variant unspecified)' },
  'Claude-3.7': { model: 'Claude 3.7 Sonnet', setting: 'No Thinking' },
  'Claude-3.7-think': { model: 'Claude 3.7 Sonnet', setting: 'Thinking' },
  'GPT-5-chat': { model: 'GPT-5 Chat' },
  'Gemma-3-4b': { model: 'Gemma 3 4B' },
  'Gemma-3-12b': { model: 'Gemma 3 12B' },
  'Gemma-3-27b': { model: 'Gemma 3 27B' },
  'InternVL3-2b': { model: 'InternVL3-2B' },
  'InternVL3-8b': { model: 'InternVL3-8B' },
  'InternVL3-14b': { model: 'InternVL3-14B' },
  'InternVL3-38b': { model: 'InternVL3-38B' },
  'InternVL3-78b': { model: 'InternVL3-78B' },
  'Qwen2.5-vl-3b': { model: 'Qwen2.5-VL-3B' },
  'Qwen2.5-vl-7b': { model: 'Qwen2.5-VL-7B' },
  'Qwen2.5-vl-32b': { model: 'Qwen2.5-VL-32B' },
  'Qwen2.5-vl-72b': { model: 'Qwen2.5-VL-72B' },
  'Llama-4-Scout': { model: 'Llama 4 Scout' },
  'Llama-4-Maverick': { model: 'Llama 4 Maverick' },
};

const PARTS = [
  ['crossViewMatch', 'Cross-View Matching', 'Spatial Tasks'],
  ['distanceJudge', 'Distance Judgment', 'Spatial Tasks'],
  ['viewpointId', 'Viewpoint Identification', 'Spatial Tasks'],
  ['spatialConsistency', '3D Spatial Consistency', 'Spatial Tasks'],
  ['actionPlan', 'Action Planning', 'Robotic Tasks'],
  ['stepExec', 'Step Execution', 'Robotic Tasks'],
  ['trajectorySel', 'Trajectory Selection', 'Robotic Tasks'],
  ['affordanceRec', 'Affordance Recognition', 'Robotic Tasks'],
] as const;

export default {
  benchmark: 'mv-robobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MV-RoboBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'MV-RoboBench zero-shot overall accuracy (%) across 1,700 multi-view robotic spatial reasoning questions from Table 2, with all four Spatial Tasks and four Robotic Tasks in parts.',
  parts: Object.fromEntries(PARTS.map(([k, name, group]) => [k, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Evaluation on MV-RoboBench/i.test(x.caption),
    );
    if (!t) throw new Error('mv-robobench: Table 2 not found');

    let inBlind = false;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Blind Evaluation$/i.test(raw)) {
        inBlind = true;
        continue;
      }
      if (/Models$|Human Evaluation$/i.test(raw)) {
        inBlind = false;
        continue;
      }
      if (inBlind) continue;
      if (isRefRow(raw) || /^Random\b|^Human\b/i.test(raw)) continue;

      const avg = firstNum(r[1]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      PARTS.forEach(([key], idx) => {
        const v = firstNum(r[idx + 3]);
        if (v !== undefined) metrics[key] = round(v, 2);
      });

      const mapped = MODEL_MAP[raw] ?? { model: raw };
      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score: round(avg, 2),
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 28) throw new Error(`mv-robobench: expected >=28 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
