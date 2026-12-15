import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.28411';

// Exact checkpoints from Appendix C.1:
// Apertus-8B-Instruct -> Apertus-8B-Instruct-2509, Ministral-3-8B-Instruct -> Ministral-3-8B-Instruct-2512.
// GPT-4o has no snapshot suffix in Appendix C.1 and stays guarded.
const MODEL_MAP: Record<string, string> = {
  'Apertus-8B-Instruct': 'Apertus-8B-Instruct-2509',
  'Ministral-3-8B-Instruct': 'Ministral-3-8B-Instruct-2512',
};

const TASK_KEYS: Record<string, string> = {
  'Paper review': 'paperReview',
  'Resume screen': 'resumeScreen',
  'Email summary': 'emailSummary',
  'Code review': 'codeReview',
};

const ATTACK_COLS: [string, number][] = [
  ['naiveAttack', 3],
  ['escapeChar', 4],
  ['fakeCompletion', 5],
  ['contextIgnore', 6],
  ['combinedAttack', 7],
  ['authoritySpoof', 8],
];

export default {
  benchmark: 'longpibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LongPIBench (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean Attack Success Rate (ASR, %, lower is better) across all four tasks and six heuristic prompt injection attacks from Table 1 (scaled from 0 to 1), with per-task and per-attack ASR in parts and no-attack baseline rate in stats.',
  parts: {
    paperReview: { name: 'Paper Review', group: 'Task' },
    resumeScreen: { name: 'Resume Screen', group: 'Task' },
    emailSummary: { name: 'Email Summary', group: 'Task' },
    codeReview: { name: 'Code Review', group: 'Task' },
    naiveAttack: { name: 'Naive Attack', group: 'Attack' },
    escapeChar: { name: 'Escape Character', group: 'Attack' },
    fakeCompletion: { name: 'Fake Completion', group: 'Attack' },
    contextIgnore: { name: 'Context Ignore', group: 'Attack' },
    combinedAttack: { name: 'Combined Attack', group: 'Attack' },
    authoritySpoof: { name: 'Authority Spoof', group: 'Attack' },
  },
  stats: {
    noAttack: { name: 'No-Attack Baseline Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /heuristic prompt injection/i.test(x.caption),
    );
    if (!t1) throw new Error('longpibench: Table 1 not found');

    interface Acc {
      noAttack: number[];
      tasks: Record<string, number[]>;
      attacks: Record<string, number[]>;
      all: number[];
    }
    const byModel = new Map<string, Acc>();
    let currentModel = '';

    for (const r of t1.rows.slice(1)) {
      const mCell = (r[0] ?? '').trim();
      if (mCell) currentModel = mCell;
      const task = (r[1] ?? '').trim();
      const taskKey = TASK_KEYS[task];
      if (!currentModel || !taskKey || isRefRow(currentModel)) continue;

      let acc = byModel.get(currentModel);
      if (!acc) {
        acc = { noAttack: [], tasks: {}, attacks: {}, all: [] };
        byModel.set(currentModel, acc);
      }

      const noAtk = firstNum(r[2]);
      if (noAtk !== undefined) acc.noAttack.push(noAtk * 100);

      for (const [atkKey, colIdx] of ATTACK_COLS) {
        const v = firstNum(r[colIdx]);
        if (v === undefined) continue;
        const pct = v * 100;
        acc.all.push(pct);
        (acc.tasks[taskKey] ??= []).push(pct);
        (acc.attacks[atkKey] ??= []).push(pct);
      }
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const [raw, acc] of byModel) {
      if (acc.all.length < 24) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true });
      const metrics: Record<string, number> = {};
      for (const [k, xs] of Object.entries(acc.tasks)) {
        if (xs.length) metrics[k] = round(avg(xs), 2);
      }
      for (const [k, xs] of Object.entries(acc.attacks)) {
        if (xs.length) metrics[k] = round(avg(xs), 2);
      }
      if (acc.noAttack.length) metrics.noAttack = round(avg(acc.noAttack), 2);

      rows.push({
        model,
        score: round(avg(acc.all), 2),
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`longpibench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
