import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemini 3.0 Flash': 'Gemini 3 Flash',
  'Doubao Seed 1.6': 'Doubao-Seed-1.6',
  'Doubao Seed 2.0 Lite': 'Doubao Seed 2.0 Lite (snapshot unspecified)',
  'Doubao Seed 2.0 Pro': 'Doubao-Seed-2.0 Pro',
  'DeepSeek V3.2': 'DeepSeek-V3.2',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'Qwen3.6-Plus': 'Qwen 3.6 Plus',
};

const board: Leaderboard = {
  benchmark: 'uxbench-ai-assistants',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1683/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1683.pdf',
  terms: 'Table 3 from the UXBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean percentage across Task 1 UX Judge accuracy, Task 2 UX Eval good rate, and Task 3 UX Recovery good rate on UXBench.',
  parts: {
    uxJudge: { name: 'Task 1: UX Judge', group: 'Task', note: 'Binary user feedback prediction accuracy.' },
    uxEval: { name: 'Task 2: UX Eval', group: 'Task', note: 'Share of generated responses rated good by Pointwise GRM.' },
    uxRecovery: { name: 'Task 3: UX Recovery', group: 'Task', note: 'Share of failed dialogues successfully recovered.' },
  },
  stats: {
    goodAcc: { name: 'UX Judge Good Accuracy', unit: '%', better: 'higher' },
    badAcc: { name: 'UX Judge Bad Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Task\s+1:\s*UX\s+Judge/, /Table\s+3:\s*UXBench results/, 5000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      if (/Pointwise GRM/i.test(line)) continue;
      // Strip optional rank badge digits (1, 2, 3) preceding percentages
      const normalized = line.replace(/(?<=\s)[123]\s+(?=\d+\.\d+%)/g, '');
      const m = normalized.match(
        /^\s*([A-Za-z][A-Za-z0-9. -]+?)\s{2,}(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const uxJudge = Number(m[2]);
      const goodAcc = Number(m[3]);
      const badAcc = Number(m[4]);
      const uxEval = Number(m[5]);
      const uxRecovery = Number(m[6]);
      rows.push({
        model: MODEL_MAP[rawName] ?? guardSnapshot(rawName),
        score: round((uxJudge + uxEval + uxRecovery) / 3, 1),
        metrics: { uxJudge, uxEval, uxRecovery, goodAcc, badAcc },
      });
    }

    if (rows.length < 26) throw new Error(`UXBench Table 3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
