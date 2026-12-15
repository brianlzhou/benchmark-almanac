import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.15958';

function mapRow(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (s === 'Qwen3_30B_A3B') return { model: 'Qwen3-30B-A3B (variant unspecified)' };
  if (s === 'Qwen3_32B') return { model: 'Qwen3-32B' };
  if (s === 'Gemma3-27b') return { model: 'Gemma-3-27B' };
  if (s === 'Qwen2.5-72b') return { model: 'Qwen2.5-72B-Instruct' };
  if (s === 'Llama3-70b') return { model: 'Llama-3.3-70B-Instruct' };
  if (s === 'Llama4-17B') return { model: 'Llama-4-17B (variant unspecified)' };
  if (s === 'Mixtral-8x22B') return { model: 'Mixtral-8x22B (variant unspecified)' };
  if (s === 'Mixtral-8x7B') return { model: 'Mixtral-8x7B (variant unspecified)' };
  if (s === 'Gemma3_12b') return { model: 'Gemma-3-12B' };
  if (s === 'Qwen3_14B') return { model: 'Qwen3-14B', setting: 'non-reasoning' };
  if (s === 'Qwen3_14B_Reasoning') return { model: 'Qwen3-14B', setting: 'reasoning' };
  if (s === 'Phi4') return { model: 'Phi-4' };
  if (s === 'Gemma3_4b') return { model: 'Gemma-3-4B' };
  if (s === 'Qwen3_4B') return { model: 'Qwen3-4B', setting: 'non-reasoning' };
  if (s === 'Qwen3_4B_Reasoning') return { model: 'Qwen3-4B', setting: 'reasoning' };
  if (s === 'Qwen3_8B') return { model: 'Qwen3-8B', setting: 'non-reasoning' };
  if (s === 'Qwen3_8B_Reasoning') return { model: 'Qwen3-8B', setting: 'reasoning' };
  if (s === 'Llama3.1_8B') return { model: 'Llama-3.1-8B-Instruct' };
  if (s === 'Mistral_7B') return { model: 'Mistral-7B (version unspecified)' };
  if (s === 'Llama3.2_3B') return { model: 'Llama-3.2-3B-Instruct' };
  if (s === 'Qwen3_1.7B') return { model: 'Qwen3-1.7B' };
  if (s === 'Qwen3_0.6B') return { model: 'Qwen3-0.6B' };
  return { model: s };
}

export default {
  benchmark: 'judgeboard',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from JudgeBoard (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    algebra: { name: 'Algebra Overall Accuracy', group: 'Math Domains', unit: '%', better: 'higher' },
    num_theory: { name: 'Number Theory Overall Accuracy', group: 'Math Domains', unit: '%', better: 'higher' },
    counting_prob: {
      name: 'Counting & Probability Overall Accuracy',
      group: 'Math Domains',
      unit: '%',
      better: 'higher',
    },
  },
  stats: {
    sw_acc: {
      name: 'Student-Wrong Accuracy',
      unit: '%',
      better: 'higher',
      note: 'Mean judging accuracy (%) on items where the student solution is wrong across the three math domains.',
    },
    elo: {
      name: 'Mean JudgeBoard Elo',
      unit: 'elo',
      better: 'higher',
      note: 'Mean Elo rating across Algebra, Number Theory, and Counting & Probability in Table 1.',
    },
  },
  headline:
    'Plain mean judging Overall Accuracy (%) across Algebra, Number Theory, and Counting & Probability (scaled from 0 to 1 into percentages) for all 22 base language model rows in Table 1 of JudgeBoard (arXiv:2511.15958), with per-domain accuracies in parts and Student-Wrong Accuracy and mean Elo in stats. Higher is better. Llama3-70b is confirmed as Llama3.3_70b in Table 3, and variant-unspecified checkpoints (Qwen3-30B-A3B, Llama4-17B, Mixtral, Mistral-7B) are guarded.',
  aliases: {
    'Qwen3-32B': 'qwen3-32b',
    'Gemma-3-27B': 'gemma-3-27b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Gemma-3-12B': 'gemma-3-12b',
    'Qwen3-14B': 'qwen3-14b',
    'Phi-4': 'phi-4',
    'Gemma-3-4B': 'gemma-3-4b',
    'Qwen3-4B': 'qwen3-4b',
    'Qwen3-8B': 'qwen3-8b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Qwen3-1.7B': 'qwen3-1-7b',
    'Qwen3-0.6B': 'qwen3-0-6b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 1:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /Qwen3_30B_A3B/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('judgeboard: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (!raw || isRefRow(raw) || /^(Large Language Models|Small Language Models)/i.test(raw)) continue;
      const vals = r.slice(1, 10).map(firstNum);
      if (vals.some((v) => v === undefined)) continue;
      const [algO, algSw, algElo, ntO, ntSw, ntElo, cpO, cpSw, cpElo] = vals as number[];
      const algPct = round(algO * 100, 2);
      const ntPct = round(ntO * 100, 2);
      const cpPct = round(cpO * 100, 2);
      const { model, setting } = mapRow(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((algPct + ntPct + cpPct) / 3, 2),
        metrics: {
          algebra: algPct,
          num_theory: ntPct,
          counting_prob: cpPct,
          sw_acc: round(((algSw + ntSw + cpSw) / 3) * 100, 2),
          elo: round((algElo + ntElo + cpElo) / 3, 1),
        },
      });
    }
    if (rows.length !== 22) throw new Error(`judgeboard: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
