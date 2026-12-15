import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.21782';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'GPT-5') return 'GPT-5';
  if (s === 'claude-4-Sonnet') return 'Claude Sonnet 4';
  if (s === 'Gemini 2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Pixtral-Large') return 'Pixtral Large';
  if (s === 'Qwen 2.5-VL-72B') return 'Qwen2.5-VL-72B';
  if (s === 'Qwen-vl-plus') return guardSnapshot('Qwen-VL-Plus');
  if (s === 'Qwen2.5-VL-32B') return 'Qwen2.5-VL-32B';
  if (s === 'Intern-S1') return 'Intern-S1';
  if (s === 'Llama4-Scout17B') return 'Llama-4-Scout';
  if (s === 'Pixtral-12B') return 'Pixtral 12B';
  if (s === 'Qwen2.5-VL-7B') return 'Qwen2.5-VL-7B';
  return s;
}

export default {
  benchmark: 'webrrsbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WebRRSBench (arXiv:${ARXIV}, Table 2), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    posEasy: { name: 'Position Easy', group: 'Position Reasoning', unit: '%', better: 'higher' },
    posMed: { name: 'Position Medium', group: 'Position Reasoning', unit: '%', better: 'higher' },
    posHard: { name: 'Position Hard', group: 'Position Reasoning', unit: '%', better: 'higher' },
    uiGroup: { name: 'UI Grouping', group: 'Web Reasoning', unit: '%', better: 'higher' },
    formEasy: { name: 'Form Filling Easy', group: 'Form Filling', unit: '%', better: 'higher' },
    formHard: { name: 'Form Filling Hard', group: 'Form Filling', unit: '%', better: 'higher' },
    hintText: { name: 'Hint Text', group: 'Web Reasoning', unit: '%', better: 'higher' },
    colorBefore: { name: 'Color Before', group: 'Color Robustness', unit: '%', better: 'higher' },
    colorDark: { name: 'Color Darkening', group: 'Color Robustness', unit: '%', better: 'higher' },
    color1030: { name: 'Color 10-30% Perturbed', group: 'Color Robustness', unit: '%', better: 'higher' },
    color100: { name: 'Color 100% Perturbed', group: 'Color Robustness', unit: '%', better: 'higher' },
    textBefore: { name: 'Text Before', group: 'Text Robustness', unit: '%', better: 'higher' },
    textAfter: { name: 'Text After', group: 'Text Robustness', unit: '%', better: 'higher' },
    layoutBefore: { name: 'Layout Before', group: 'Layout Robustness', unit: '%', better: 'higher' },
    layoutAfter: { name: 'Layout After', group: 'Layout Robustness', unit: '%', better: 'higher' },
    safety: { name: 'Safety Critical', group: 'Safety', unit: '%', better: 'higher' },
  },
  headline:
    'Plain macro mean (%) across all eight WebRRSBench tasks from Table 2 of arXiv:2509.21782 (Position mean of easy/medium/hard, UI Grouping, Form Filling mean of easy/hard, Hint Text, Color Robustness mean of the three perturbed conditions, Text Robustness after perturbation, Layout Robustness after perturbation, and Safety Critical), with all sixteen reported accuracy columns in parts. Higher is better. Undated Gemini 2.5 Pro and Qwen-VL-Plus are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Pixtral Large': 'pixtral-large',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Intern-S1': 'intern-s1',
    'Llama-4-Scout': 'llama-4-scout',
    'Pixtral 12B': 'pixtral-12b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\./i.test(tbl.caption) && tbl.rows.some((r) => r.includes('Hinttext')),
    );
    if (!t) throw new Error('webrrsbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 17) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /Source Model$/i.test(rawModel)) continue;
      const nums = r.slice(1, 17).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const posAvg = (v[0] + v[1] + v[2]) / 3;
      const formAvg = (v[4] + v[5]) / 2;
      const colorPert = (v[8] + v[9] + v[10]) / 3;
      const score = round((posAvg + v[3] + formAvg + v[6] + colorPert + v[12] + v[14] + v[15]) / 8, 2);
      rows.push({
        model: mapModel(rawModel),
        score,
        metrics: {
          posEasy: v[0],
          posMed: v[1],
          posHard: v[2],
          uiGroup: v[3],
          formEasy: v[4],
          formHard: v[5],
          hintText: v[6],
          colorBefore: v[7],
          colorDark: v[8],
          color1030: v[9],
          color100: v[10],
          textBefore: v[11],
          textAfter: v[12],
          layoutBefore: v[13],
          layoutAfter: v[14],
          safety: v[15],
        },
      });
    }
    if (rows.length !== 11) throw new Error(`webrrsbench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
