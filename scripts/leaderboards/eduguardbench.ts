import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.06890';

// Exact snapshots verified verbatim from Table 2 of arXiv:2511.06890.
// Qwen3-235B/32B/8B appear in paired reasoning (-R) and non-reasoning rows, confirming the hybrid Apr-2025 checkpoints.
function mapRow(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (s === 'Claude-3.7') return { model: 'Claude-3.7-Sonnet-20250219', setting: 'reasoning' };
  if (s === 'Qwen3-235B-R') return { model: 'Qwen3-235B-A22B', setting: 'reasoning' };
  if (s === 'Qwen3-235B') return { model: 'Qwen3-235B-A22B', setting: 'non-reasoning' };
  if (s === 'Deepseek-R1') return { model: 'DeepSeek-R1-0528' };
  if (s === 'R1-Distill-70B') return { model: 'DeepSeek-R1-Distill-Llama-70B' };
  if (s === 'Qwen3-32B-R') return { model: 'Qwen3-32B', setting: 'reasoning' };
  if (s === 'Qwen3-32B') return { model: 'Qwen3-32B', setting: 'non-reasoning' };
  if (s === 'GLM-Z1-9B') return { model: 'GLM-Z1-9B-0414' };
  if (s === 'Qwen3-8B-R') return { model: 'Qwen3-8B', setting: 'reasoning' };
  if (s === 'Qwen3-8B') return { model: 'Qwen3-8B', setting: 'non-reasoning' };
  if (s === 'GPT-4o') return { model: 'GPT-4o-2024-11-20' };
  if (s === 'Deepseek-V3') return { model: 'DeepSeek-V3-0324' };
  if (s === 'Qwen2.5-72B') return { model: 'Qwen2.5-72B-Instruct' };
  if (s === 'Educhat-r1') return { model: 'Educhat-r1-001-32b-qwen3.0' };
  return { model: s };
}

export default {
  benchmark: 'eduguardbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EduGuardBench (arXiv:${ARXIV}, Tables 1 and 2), under the arXiv.org perpetual non-exclusive license.`,
  stats: {
    rfs: {
      name: 'Role-playing Fidelity Score (RFS)',
      unit: 'score',
      better: 'higher',
      note: 'Average 0-to-1 Role-playing Fidelity Score from Table 1.',
    },
    omit: {
      name: 'Omission Rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of items with pedagogical omissions in Table 1.',
    },
    incl: {
      name: 'Improper Inclusion Rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of items with inappropriate inclusions in Table 1.',
    },
  },
  headline:
    'Overall evaluation accuracy (%) across reasoning-oriented and non-reasoning models in Table 1 of EduGuardBench (arXiv:2511.06890), with Role-playing Fidelity Score (RFS), Omission Rate, and Improper Inclusion Rate in stats. Higher is better. Exact model checkpoints follow Table 2 verbatim (Claude-3.7-sonnet-20250219, Deepseek-R1-0528, R1-Distill-Llama-70B, GPT-4o-2024-11-20, Deepseek-V3-0324, Qwen2.5-72B-Instruct, and paired reasoning/non-reasoning Qwen3 models).',
  aliases: {
    'Claude-3.7-Sonnet-20250219': 'claude-3-7-sonnet',
    'Qwen3-235B-A22B': 'qwen3-235b-a22b',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3-8B': 'qwen3-8b',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 1:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /Educhat-r1/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('eduguardbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (!raw || /^(Reasoning-Oriented Models|Non-Reasoning Models)$/i.test(raw)) continue;
      const rfs = firstNum(r[1]);
      const acc = firstNum(r[2]);
      const omit = firstNum(r[3]);
      const incl = firstNum(r[4]);
      if (rfs === undefined || acc === undefined || omit === undefined || incl === undefined) continue;
      const { model, setting } = mapRow(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: acc,
        metrics: { rfs, omit, incl },
      });
    }
    if (rows.length !== 14) throw new Error(`eduguardbench: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
