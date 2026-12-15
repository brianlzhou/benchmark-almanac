import {
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.07148';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'GPT-5-nano': 'gpt-5-nano',
  'GPT-4.1': 'gpt-4-1',
  'GPT-4.1-nano': 'gpt-4-1-nano',
  'GPT-oss-20B': 'gpt-oss-20b',
  'DeepSeek-V3.2': 'deepseek-v3-2',
  'Qwen3-4B-Inst': 'qwen3-4b-instruct-2507',
  'Qwen3-4B-Think': 'qwen3-4b-thinking-2507',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3-14B': 'qwen3-14b',
  'Ministral-3-8B-Inst': 'ministral-3-8b-instruct',
};

export default {
  benchmark: 'time-puzzles',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Time Puzzles (arXiv:2601.07148, Table 1, with exact snapshots and Hugging Face repository IDs in Table 4), licensed under CC BY 4.0.',
  parts: {
    jaccard_index: { name: 'Jaccard Index', group: 'Metric', unit: '%', better: 'higher' },
    f1: { name: 'F1', group: 'Metric', unit: '%', better: 'higher' },
  },
  headline:
    'Exact-match accuracy (%) across 600 implicit-constraint temporal reasoning puzzles in the tool-less setting on Time Puzzles from Table 1 of arXiv:2601.07148. Higher is better. Exact model snapshots and Hugging Face checkpoints are verified in Table 4.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table\s+1\b/i.test(t.caption) &&
        t.rows.some((r) => r.some((c) => /EM\s*\(%\)/i.test(c))),
    );
    if (!tbl) throw new Error('time-puzzles: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      if (r.length < 5) continue;
      const rawName = (r[0] ?? '').trim();
      if (!rawName || /^Model$/i.test(rawName)) continue;

      const em = firstNum(r[1]);
      const ji = firstNum(r[2]);
      const f1 = firstNum(r[3]);
      const tks = firstNum(r[4]);
      if (em === undefined || ji === undefined || f1 === undefined || tks === undefined) continue;

      let model = rawName;
      let setting: string | undefined;

      if (rawName === 'DeepSeek-V3.2-R') {
        model = 'DeepSeek-V3.2';
        setting = 'Thinking';
      } else if (rawName === 'DeepSeek-V3.2') {
        model = 'DeepSeek-V3.2';
        setting = 'Non-thinking';
      } else if (rawName === 'Ministral-3-8B-R') {
        model = 'Ministral-3-8B-Reasoning-2512';
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: em,
        tokens: Math.round(tks),
        metrics: {
          jaccard_index: ji,
          f1,
        },
      });
    }

    if (rows.length !== 13) {
      throw new Error(`time-puzzles: expected 13 rows from Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
