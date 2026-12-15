import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.06501';

// Table S4 explicitly gives full checkpoint names: GLM-4.1V-9B-Thinking and Nemotron-Nano-12B-v2-VL.
const MODEL_MAP: Record<string, string> = {
  'MIMO-v2.5': 'MiMo-V2.5',
  'GLM-4.1V-9B': 'GLM-4.1V-9B-Thinking',
  'Gemma3n-E4B-it': 'Gemma 3n E4B',
  'Nemotron-Nano-12B': 'Nemotron-Nano-12B-v2-VL',
};

export default {
  benchmark: 'c4-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from C4 Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Primary cross-concept accuracy (%) across tasks T1 through T4 on 221 Chengyu items from Table 2, with per-task accuracies in parts.',
  aliases: {
    'Gemma 3n E4B': 'gemma-3n-e4b',
    'Nemotron-Nano-12B-v2-VL': 'nemotron-nano-12b-v2-vl',
  },
  parts: {
    t1: { name: 'T1 Image Only', group: 'Task Form' },
    t2: { name: 'T2 Image and General Hint', group: 'Task Form' },
    t3: { name: 'T3 Four-Candidate MCQ', group: 'Task Form' },
    t4: { name: 'T4 Image and Structured Explanation', group: 'Task Form' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Primary accuracy and task-form breakdown/i.test(x.caption),
    );
    if (!t) throw new Error('c4-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const primary = firstNum(r[5]);
      if (primary === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['t1', 1], ['t2', 2], ['t3', 3], ['t4', 4],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(primary, 1),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`c4-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
