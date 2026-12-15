import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.03430';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Qwen3-VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
  'Qwen2.5-VL-32B-Instruct': 'qwen2-5-vl-32b',
  'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
  'Qwen3-VL-Flash': 'qwen3-vl-flash',
  'Qwen3-VL-Plus': 'qwen3-vl-plus',
};

export default {
  benchmark: 'proact-75',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from ProAct-75 (arXiv:2602.03430, Table 1), licensed under CC BY 4.0.',
  parts: {
    trigger_mf1: { name: 'Trigger mF1', group: 'Macro Detection', unit: '%', better: 'higher' },
    task_mf1: { name: 'Task mF1', group: 'Macro Detection', unit: '%', better: 'higher' },
    step_mf1: { name: 'Step mF1', group: 'Macro Detection', unit: '%', better: 'higher' },
    pa: { name: 'Proactive Action Accuracy (PA)', group: 'Proactive Action', unit: '%', better: 'higher' },
    trigger_f1: { name: 'Trigger F1', group: 'Micro Detection', unit: '%', better: 'higher' },
    task_f1: { name: 'Task F1', group: 'Micro Detection', unit: '%', better: 'higher' },
    step_f1: { name: 'Step F1', group: 'Micro Detection', unit: '%', better: 'higher' },
  },
  stats: {
    ed: { name: 'Future Action Edit Distance (ED)', unit: 'score', better: 'lower' },
    ss: { name: 'Simulation Score (SS)', unit: 'score', better: 'higher' },
  },
  headline:
    'Plain mean of Trigger mF1, Task mF1, Step mF1, and Proactive Action Accuracy (PA, %) on ProAct-75 from Table 1 of arXiv:2602.03430. Higher is better. Undated GPT-4o, Gemini-2.5-Flash, Gemini-2.5-Pro, variant-unspecified Qwen3-Omni-30B, and task-trained ProAct-Helper checkpoints remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1:\s*Main results on ProAct-75/i.test(t.caption) &&
        t.rows.some((r) => /Qwen3-VL-30B-A3B-Instruct/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('proact-75: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let helperScale = '3B';
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Base Model|Open-Source mllm|Closed-Source mllm)/i.test(raw) || isRefRow(raw)) {
        continue;
      }
      if (/ProAct-Helper\s*\(based on/i.test(raw)) {
        if (/7B/i.test(raw)) helperScale = '7B';
        else if (/3B/i.test(raw)) helperScale = '3B';
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 15) continue;
      // Trigger: mAcc, mF1, Acc, F1 | Task: mAcc, mF1, Acc, F1 | Step: mAcc, mF1, Acc, F1 | ED | SS | PA
      const [, trigMf1, , trigF1, , taskMf1, , taskF1, , stepMf1, , stepF1, ed, ss, pa] = nums;

      let model: string;
      if (/^ProAct-Helper\s*\(plain\)$/i.test(raw)) {
        model = `ProAct-Helper-${helperScale} (plain)`;
      } else if (/^ProAct-Helper$/i.test(raw)) {
        model = `ProAct-Helper-${helperScale}`;
      } else if (/^Qwen3-Omni-30B$/i.test(raw)) {
        model = 'Qwen3-Omni-30B-A3B (variant unspecified)';
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      rows.push({
        model,
        score: round((trigMf1 + taskMf1 + stepMf1 + pa) / 4, 2),
        metrics: {
          trigger_mf1: trigMf1,
          task_mf1: taskMf1,
          step_mf1: stepMf1,
          pa,
          trigger_f1: trigF1,
          task_f1: taskF1,
          step_f1: stepF1,
          ed,
          ss,
        },
      });
    }
    if (rows.length !== 13) {
      throw new Error(`proact-75: expected 13 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
