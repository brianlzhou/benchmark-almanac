import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.10550';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'Qwen-3.5-9B': 'qwen3-5-9b',
  'Qwen-3.5-27B': 'qwen3-5-27b',
  'Qwen-3.5-35B-A3B': 'qwen3-5-35b-a3b',
  'Claude-Opus-4.5': 'claude-opus-4-5',
  'Claude-Opus-4.6': 'claude-opus-4-6',
  'GPT-5.2': 'gpt-5-2',
  'GPT-5.4': 'gpt-5-4',
  'Gemini-3.1-Pro-Preview': 'gemini-3-1-pro',
  'MiniMax-M2.7': 'minimax-m2-7',
  'GLM-5': 'glm-5',
  'Kimi-K2.5': 'kimi-k2-5',
};

export default {
  benchmark: 'mmmdc-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MMMDC-Bench / MMM-Bench (arXiv:2605.10550, Table 5), arXiv perpetual non-exclusive license.',
  parts: {
    l1_acc: { name: 'Level 1 Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    l2_acc: { name: 'Level 2 Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    l3_acc: { name: 'Level 3 Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    l4_acc: { name: 'Level 4 Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    l5_acc: { name: 'Level 5 Accuracy', group: 'Accuracy', unit: '%', better: 'higher' },
    l1_f1: { name: 'Level 1 Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    l2_f1: { name: 'Level 2 Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    l3_f1: { name: 'Level 3 Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    l4_f1: { name: 'Level 4 Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
    l5_f1: { name: 'Level 5 Macro-F1', group: 'Macro-F1', unit: '%', better: 'higher' },
  },
  headline:
    'Hierarchical F1 (HF1, %) across five taxonomy levels on MMMDC-Bench (MMM-Bench) from Table 5 of arXiv:2605.10550. Higher is better. Bare Qwen3-VL-8B and Qwen-3-VL235B-A22B lack Instruct/Thinking tags and remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 5\s*:\s*Overall classification performance on MMM-Bench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Claude-Opus-4.6'),
    );
    if (!tbl) throw new Error('mmmdc-bench: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Model|Weights Models|API Models|L1)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 11) continue;
      const [l1a, l2a, l3a, l4a, l5a, l1f, l2f, l3f, l4f, l5f, hf1] = nums;
      const model = KNOWN[raw]
        ? raw
        : /Qwen-?3-VL/i.test(raw)
          ? `${raw} (variant unspecified)`
          : guardSnapshot(raw);
      rows.push({
        model,
        score: hf1,
        metrics: {
          l1_acc: l1a,
          l2_acc: l2a,
          l3_acc: l3a,
          l4_acc: l4a,
          l5_acc: l5a,
          l1_f1: l1f,
          l2_f1: l2f,
          l3_f1: l3f,
          l4_f1: l4f,
          l5_f1: l5f,
        },
      });
    }
    if (rows.length !== 15) throw new Error(`mmmdc-bench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
