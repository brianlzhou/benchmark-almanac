import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.00491';

const T8_NAME_MAP: Record<string, string> = {
  'SenseNova-SI-Q3VL-8B': 'SenseNova-SI-1.1-Qwen3-VL-8B',
  'SenseNova-SI-IV3-8B': 'SenseNova-SI-1.1-InternVL3-8B',
};

export default {
  benchmark: 'mindedit-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MindEdit-Bench (arXiv:${ARXIV}) HTML Tables 5, 6, and 8 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Pooled accuracy (%) across all 1,003 multi-view mental-editing questions (3-run mean) from Tables 5 and 6, with all six task accuracies in parts and L5 meta-option selection rate from Table 8 in stats.',
  aliases: {
    'Gemini-3.1-Pro-Preview': 'gemini-3-1-pro',
    'Doubao-Seed-2.0-Pro': 'doubao-seed-2-0-pro',
    'Claude-Opus-4-6': 'claude-opus-4-6',
    'GPT-5.4': 'gpt-5-4',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
    'Kimi-K2.5': 'kimi-k2-5',
    'InternVL3-8B': 'internvl3-8b',
    'RoboBrain2.5-8B': 'robobrain-2-5-8b',
    'SenseNova-SI-1.1-InternVL3-8B': 'sensenova-si-1-1-internvl3-8b',
    'GLM-4.6V-Flash': 'glm-4-6v-flash',
  },
  parts: {
    l1: { name: 'L1: Cross-View Object Relations' },
    l2: { name: 'L2: Camera Motion' },
    l3a: { name: 'L3a: Single-View Perspective Taking' },
    l3b: { name: 'L3b: Cross-View Perspective Taking' },
    l4: { name: 'L4: Spatial Editing' },
    l5: { name: 'L5: Cross-View Visibility Editing' },
  },
  stats: {
    metaOptionRate: { name: 'L5 None-of-the-Above Selection Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /Per-model, per-task accuracy/i.test(x.caption),
    );
    if (!t5) throw new Error('mindedit-bench: Table 5 not found');

    const t8 = tables.find(
      (x) => /Table 8\b/i.test(x.caption) && /meta-option selection rate/i.test(x.caption),
    );
    const metaOptByModel = new Map<string, number>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const v = firstNum(r[1]);
        if (v === undefined) continue;
        const norm = guardSnapshot(T8_NAME_MAP[raw] ?? raw);
        metaOptByModel.set(norm, round(v, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(?:Mean|Random)\b/i.test(raw) || isRefRow(raw)) continue;
      const score = firstNum(r[8]);
      if (score === undefined) continue;

      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['l1', 2], ['l2', 3], ['l3a', 4], ['l3b', 5], ['l4', 6], ['l5', 7],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }
      const mo = metaOptByModel.get(model);
      if (mo !== undefined) metrics.metaOptionRate = mo;

      rows.push({
        model,
        setting: 'Baseline',
        trials: 3,
        score: round(score, 1),
        metrics,
      });
    }

    const t6 = tables.find(
      (x) => /Table 6\b/i.test(x.caption) && /chain-of-thought/i.test(x.caption),
    );
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const set = (r[1] ?? '').trim();
        if (!raw || !/^\+\s*CoT$/i.test(set)) continue;
        const score = firstNum(r[8]);
        if (score === undefined) continue;
        const metrics: Record<string, number> = {};
        const cols: [string, number][] = [
          ['l1', 2], ['l2', 3], ['l3a', 4], ['l3b', 5], ['l4', 6], ['l5', 7],
        ];
        for (const [k, idx] of cols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) metrics[k] = round(v, 1);
        }
        rows.push({
          model: guardSnapshot(raw),
          setting: 'CoT',
          trials: 3,
          score: round(score, 1),
          metrics,
        });
      }
    }

    if (rows.length < 19) throw new Error(`mindedit-bench: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
