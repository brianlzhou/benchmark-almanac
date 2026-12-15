import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.26165';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GLM-4.1V-9B') return 'GLM-4.1V-9B-Thinking';
  if (s === 'Phi-4') return 'Phi-4-multimodal';
  if (s === 'Kimi-VL-A3B') return 'Kimi-VL-A3B (variant unspecified)';
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini-2.5-Pro');
  return s;
}

export default {
  benchmark: 'human-mme',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Human-MME (arXiv:${ARXIV}, Table 2), licensed under CC BY-SA 4.0.`,
  parts: {
    fu: { name: 'Face Understanding', group: 'Dimensions', unit: '%', better: 'higher' },
    bu: { name: 'Body Understanding', group: 'Dimensions', unit: '%', better: 'higher' },
    hu: { name: 'HOI Understanding', group: 'Dimensions', unit: '%', better: 'higher' },
    miu: { name: 'Multi-Image Understanding', group: 'Dimensions', unit: '%', better: 'higher' },
    mpr: { name: 'Multi-Person Reasoning', group: 'Dimensions', unit: '%', better: 'higher' },
    id: { name: 'Intention Discrimination', group: 'Dimensions', unit: '%', better: 'higher' },
    cd: { name: 'Causal Discrimination', group: 'Dimensions', unit: '%', better: 'higher' },
    ed: { name: 'Emotion Discrimination', group: 'Dimensions', unit: '%', better: 'higher' },
    bbox: { name: 'Bounding Box', group: 'Question Components', unit: '%', better: 'higher' },
    choice: { name: 'Choice', group: 'Question Components', unit: '%', better: 'higher' },
    shortAnswer: { name: 'Short-Answer', group: 'Question Components', unit: '%', better: 'higher' },
    ranking: { name: 'Ranking', group: 'Question Components', unit: '%', better: 'higher' },
    judgment: { name: 'Judgment', group: 'Question Components', unit: '%', better: 'higher' },
  },
  headline:
    'Average score (%) across the eight human-centric perception and reasoning dimensions in Table 2 of Human-MME (arXiv:2509.26165), with all eight dimensions and five question components in parts. Higher is better. Phi-4 maps to Phi-4-multimodal per Table 6, while undated GPT-4o, Gemini 2.5 Pro, and unspecified Kimi-VL-A3B are guarded.',
  aliases: {
    'GLM-4.5V': 'glm-4-5v',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Intern-S1': 'intern-s1',
    'InternVL3-78B': 'internvl3-78b',
    'InternVL3.5-38B': 'internvl3-5-38b',
    'Llama-4-Scout': 'llama-4-scout',
    'LLaVA-NeXT-72B': 'llava-next-72b',
    'Aya-vision-32B': 'aya-vision-32b',
    'Gemma3-27B': 'gemma-3-27b',
    'MiniCPM-V-4.5': 'minicpm-v-4-5',
    'Phi-4-multimodal': 'phi-4-multimodal',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('MIU') && r.includes('MPR')),
    );
    if (!t) throw new Error('human-mme: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 15) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const nums = r.slice(1, 15).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[8],
        metrics: {
          fu: v[0],
          bu: v[1],
          hu: v[2],
          miu: v[3],
          mpr: v[4],
          id: v[5],
          cd: v[6],
          ed: v[7],
          bbox: v[9],
          choice: v[10],
          shortAnswer: v[11],
          ranking: v[12],
          judgment: v[13],
        },
      });
    }
    if (rows.length !== 17) throw new Error(`human-mme: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
