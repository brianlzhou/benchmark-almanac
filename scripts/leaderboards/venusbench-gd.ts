import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.16501';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw).replace(/\s+\[\d+\]\s*$/, '').replace(/\s+/g, ' ').trim();
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Gemini 2.5 Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Claude-Sonnet-4.0') return 'Claude Sonnet 4';
  if (s === 'Qwen3-VL-4B') return guardSnapshot('Qwen3-VL-4B');
  if (s === 'Qwen3-VL-8B') return guardSnapshot('Qwen3-VL-8B');
  if (s === 'Qwen3-VL-30B-A3B') return guardSnapshot('Qwen3-VL-30B-A3B');
  if (s === 'MiniCPM-V4.5-8B') return 'MiniCPM-V 4.5';
  if (s === 'UI-TARS-1.5-7B') return 'UI-TARS-1.5-7B';
  if (s === 'Jedi -7B') return 'Jedi-7B';
  return s;
}

export default {
  benchmark: 'venusbench-gd',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VenusBench-GD (arXiv:${ARXIV}, Table 5), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    basicAvg: { name: 'Basic Tasks Avg', group: 'Summary', unit: '%', better: 'higher' },
    advAvg: { name: 'Advanced Tasks Avg', group: 'Summary', unit: '%', better: 'higher' },
    element: { name: 'Element Grounding', group: 'Basic Tasks', unit: '%', better: 'higher' },
    visual: { name: 'Visual Grounding', group: 'Basic Tasks', unit: '%', better: 'higher' },
    spatial: { name: 'Spatial Grounding', group: 'Basic Tasks', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning Grounding', group: 'Advanced Tasks', unit: '%', better: 'higher' },
    functional: { name: 'Functional Grounding', group: 'Advanced Tasks', unit: '%', better: 'higher' },
    refusal: { name: 'Refusal Grounding', group: 'Advanced Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Overall bilingual GUI grounding accuracy (%) across all 6,166 Basic and Advanced tasks in Table 5 (standard setting) of VenusBench-GD (arXiv:2512.16501), with Basic, Advanced, and all six per-task accuracies in parts. Higher is better. Undated GPT-4o, Gemini 2.5 Pro, and variant-unspecified Qwen3-VL checkpoints are guarded.',
  aliases: {
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-30B-A3B': 'internvl3-5-30b-a3b',
    'MiniCPM-V 4.5': 'minicpm-v-4-5',
    'UI-TARS-1.5-7B': 'ui-tars-1-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.length >= 30 &&
        tbl.rows.some((r) => /Basic Tasks/i.test(r.join(' ')) && /Advanced Tasks/i.test(r.join(' '))),
    );
    if (!t) throw new Error('venusbench-gd: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^(?:Closed-source|General Open-source|GUI-specific)/i.test(raw)) continue;
      const nums = r.slice(1, 10).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[8],
        metrics: {
          element: v[0],
          visual: v[1],
          spatial: v[2],
          basicAvg: v[3],
          reasoning: v[4],
          functional: v[5],
          refusal: v[6],
          advAvg: v[7],
        },
      });
    }
    if (rows.length !== 30) throw new Error(`venusbench-gd: expected 30 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
