import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.23909';

interface ColSpec {
  col: number;
  model: string;
  setting?: string;
}

const COLS: ColSpec[] = [
  { col: 2, model: 'GPT-4.1' },
  { col: 3, model: 'GPT-5' },
  { col: 4, model: guardSnapshot('Gemini-2.5-Pro') },
  { col: 5, model: 'Qwen2.5-VL-7B' },
  { col: 6, model: 'Qwen2.5-VL-32B' },
  { col: 7, model: 'Qwen2.5-VL-72B' },
  { col: 8, model: 'EditScore-7B', setting: 'Base' },
  { col: 9, model: 'EditScore-7B', setting: 'Avg@4' },
  { col: 10, model: 'EditScore-32B', setting: 'Base' },
  { col: 11, model: 'EditScore-32B', setting: 'Avg@4' },
  { col: 12, model: 'EditScore-72B', setting: 'Base' },
  { col: 13, model: 'EditScore-72B', setting: 'Avg@4' },
];

const ROW_KEYS: Record<string, string> = {
  'Overall|PF': 'overallPf',
  'Overall|C': 'overallC',
  'Overall|O': 'score',
  'Subject|PF': 'subjectPf',
  'Subject|C': 'subjectC',
  'Subject|O': 'subjectO',
  'Appear.|PF': 'appearPf',
  'Appear.|C': 'appearC',
  'Appear.|O': 'appearO',
  'Scene|PF': 'scenePf',
  'Scene|C': 'sceneC',
  'Scene|O': 'sceneO',
  'Advanced|PF': 'advPf',
  'Advanced|C': 'advC',
  'Advanced|O': 'advO',
};

export default {
  benchmark: 'editreward-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EditReward-Bench (arXiv:${ARXIV}, Table 2), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    overallPf: { name: 'Overall Prompt Following', group: 'Overall', unit: 'score', better: 'higher' },
    overallC: { name: 'Overall Consistency', group: 'Overall', unit: 'score', better: 'higher' },
    subjectPf: { name: 'Subject Prompt Following', group: 'Subject', unit: 'score', better: 'higher' },
    subjectC: { name: 'Subject Consistency', group: 'Subject', unit: 'score', better: 'higher' },
    subjectO: { name: 'Subject Overall', group: 'Subject', unit: 'score', better: 'higher' },
    appearPf: { name: 'Appearance Prompt Following', group: 'Appearance', unit: 'score', better: 'higher' },
    appearC: { name: 'Appearance Consistency', group: 'Appearance', unit: 'score', better: 'higher' },
    appearO: { name: 'Appearance Overall', group: 'Appearance', unit: 'score', better: 'higher' },
    scenePf: { name: 'Scene Prompt Following', group: 'Scene', unit: 'score', better: 'higher' },
    sceneC: { name: 'Scene Consistency', group: 'Scene', unit: 'score', better: 'higher' },
    sceneO: { name: 'Scene Overall', group: 'Scene', unit: 'score', better: 'higher' },
    advPf: { name: 'Advanced Prompt Following', group: 'Advanced', unit: 'score', better: 'higher' },
    advC: { name: 'Advanced Consistency', group: 'Advanced', unit: 'score', better: 'higher' },
    advO: { name: 'Advanced Overall', group: 'Advanced', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall Quality pairwise accuracy (0 to 1 scale) on EditReward-Bench from Table 2 of arXiv:2509.23909, with Prompt Following, Consistency, and four edit-category breakdowns in parts. Higher is better. Undated Gemini 2.5 Pro is guarded, and LoRA fine-tuned EditScore reward models remain separate from base Qwen2.5-VL checkpoints.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && /EditReward-Bench/i.test(tbl.caption),
    );
    if (!t) throw new Error('editreward-bench: Table 2 not found');

    const byCol = COLS.map(() => ({} as Record<string, number>));
    for (const r of t.rows.slice(2)) {
      if (r.length < 14) continue;
      const key = ROW_KEYS[`${cleanLtxCell(r[0])}|${cleanLtxCell(r[1])}`];
      if (!key) continue;
      COLS.forEach((spec, idx) => {
        const val = firstNum(r[spec.col]);
        if (val !== undefined) byCol[idx][key] = val;
      });
    }

    const rows: LeaderboardRow[] = [];
    COLS.forEach((spec, idx) => {
      const m = byCol[idx];
      if (m.score === undefined) return;
      const { score, ...rest } = m;
      const row: LeaderboardRow = { model: spec.model, score, metrics: rest };
      if (spec.setting) row.setting = spec.setting;
      rows.push(row);
    });
    if (rows.length !== 12) throw new Error(`editreward-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
