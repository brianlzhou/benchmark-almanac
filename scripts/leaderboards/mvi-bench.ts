import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.14159';

// Exact open-weight checkpoints explicitly listed in Table 5 (Appendix D.2).
// Closed-source API checkpoints (GPT-4o, Gemini-2.5-Flash, Gemini-2.5-Pro) are not dated in Table 5 and stay guarded.
const MODEL_MAP: Record<string, string> = {
  'LLaVA-OV (7B)': 'LLaVA-OneVision-7B',
  'Molmo (7B)': 'Molmo-7B-D-0924',
  'SAIL-VL2 (2B)': 'SAIL-VL2-2B',
  'SAIL-VL2 (8B)': 'SAIL-VL2-8B',
  'SAIL-VL-2-8B': 'SAIL-VL2-8B',
  'InternVL3 (2B)': 'InternVL3-2B',
  'InternVL3 (8B)': 'InternVL3-8B',
  'InternVL3 (78B)': 'InternVL3-78B',
  'Qwen2-VL (72B)': 'Qwen2-VL-72B-Instruct',
  'Qwen2-VL-72B': 'Qwen2-VL-72B-Instruct',
  'Qwen2.5-VL (3B)': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL (7B)': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL (32B)': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL (72B)': 'Qwen2.5-VL-72B-Instruct',
  'GPT-5 Chat': 'GPT-5-Chat',
  'GPT-5-thinking': 'GPT-5',
};

export default {
  benchmark: 'mvi-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MVI-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 4.`,
  headline: 'Overall accuracy on misleading visual inputs (Acc_m, %) from Tables 2 and 4, with per-category misleading accuracy in parts and overall MVI-Sensitivity in stats.',
  parts: {
    resemblance: { name: 'Resemblance', group: 'Category' },
    representation: { name: 'Representation', group: 'Category' },
    material: { name: 'Material', group: 'Category' },
    mirror: { name: 'Mirror', group: 'Category' },
    occlusion: { name: 'Occlusion', group: 'Category' },
    illusion: { name: 'Illusion', group: 'Category' },
  },
  stats: {
    sensitivity: { name: 'MVI-Sensitivity', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Performance comparison on MVI-Bench/i.test(x.caption));
    if (!t2) throw new Error('mvi-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(3)) {
      const raw = (r[0] ?? '').replace(/\u2011/g, '-').trim();
      if (!raw || isRefRow(raw) || /Human|Open-source|Closed-source/i.test(raw)) continue;
      const overall = firstNum(r[19]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const catCols: [string, number][] = [
        ['resemblance', 2],
        ['representation', 5],
        ['material', 8],
        ['mirror', 11],
        ['occlusion', 14],
        ['illusion', 17],
      ];
      for (const [k, idx] of catCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      const sens = firstNum(r[20]);
      if (sens !== undefined) metrics.sensitivity = round(sens, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overall, 2),
        metrics,
      });
    }

    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /thinking process/i.test(x.caption));
    if (t4) {
      let inThinking = false;
      for (const r of t4.rows.slice(1)) {
        const raw = (r[0] ?? '').replace(/\u2011/g, '-').trim();
        if (/^w\/ thinking process/i.test(raw)) {
          inThinking = true;
          continue;
        }
        if (/^w\/o thinking process/i.test(raw)) {
          inThinking = false;
          continue;
        }
        if (!inThinking || !raw || isRefRow(raw)) continue;
        const overall = firstNum(r[7]);
        if (overall === undefined) continue;
        const metrics: Record<string, number> = {};
        const keys = ['resemblance', 'representation', 'material', 'mirror', 'occlusion', 'illusion'];
        for (let i = 0; i < keys.length; i++) {
          const v = firstNum(r[1 + i]);
          if (v !== undefined) metrics[keys[i]] = round(v, 2);
        }
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          setting: 'thinking',
          score: round(overall, 2),
          metrics,
        });
      }
    }

    if (rows.length < 18) throw new Error(`mvi-bench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
