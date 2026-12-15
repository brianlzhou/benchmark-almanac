import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/JIA-Lab-research/MR-GSM8K';
const FEED = 'https://raw.githubusercontent.com/JIA-Lab-research/MR-GSM8K/main/README.md';

export default {
  benchmark: 'mr-gsm8k',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official JIA-Lab-research MR-GSM8K GitHub repository README.',
  headline: 'Meta-reasoning MR-Score (%) on MR-GSM8K at 0-shot and 3-shot from the official repository README, with Task 1 MCC, Task 2 accuracy, and Task 3 accuracy in parts.',
  aliases: {
    'Phi3-3.8B': 'phi-3-mini-3-8b',
    'Llama3-8B-Instruct': 'llama-3-8b',
    'Llama3-70B-Instruct': 'llama-3-70b',
    'Qwen1.5-72B-Chat': 'qwen1-5-72b',
    'Deepseek-v2-236B': 'deepseek-v2-moe-236b-may-2024',
    'Claude3-Haiku': 'claude-3-haiku',
    'Claude3-Sonnet': 'claude-3-sonnet',
  },
  parts: {
    task1Mcc: 'Task 1 MCC',
    task2Acc: 'Task 2 Accuracy',
    task3Acc: 'Task 3 Accuracy',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find((t) => /MR-Score k=0/i.test(t[0]?.[7] ?? ''));
    if (!tbl) throw new Error('mr-gsm8k: evaluation table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || r.length < 9) continue;
      const model = guardUndated(raw);
      for (const [setting, t1c, t2c, t3c, mrc] of [
        ['0-shot', 1, 3, 5, 7],
        ['3-shot', 2, 4, 6, 8],
      ] as const) {
        const score = num(r[mrc]);
        if (score === undefined) continue;
        const metrics: Record<string, number> = {};
        const t1 = num(r[t1c]); if (t1 !== undefined) metrics.task1Mcc = t1;
        const t2 = num(r[t2c]); if (t2 !== undefined) metrics.task2Acc = t2;
        const t3 = num(r[t3c]); if (t3 !== undefined) metrics.task3Acc = t3;
        rows.push({ model, setting, score, metrics });
      }
    }
    if (rows.length < 20) throw new Error(`mr-gsm8k: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
