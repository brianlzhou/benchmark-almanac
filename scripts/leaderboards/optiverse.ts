import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxSpanTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2604.21510';

const board: Leaderboard = {
  benchmark: 'optiverse',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2604.21510)',
  headline: 'Overall solution accuracy (%) across 1,000 optimization problems (Table 3)',
  parts: {
    mp: { name: 'Mathematical Programming', group: 'Domain', unit: '%', better: 'higher' },
    co: { name: 'Combinatorial Optimization', group: 'Domain', unit: '%', better: 'higher' },
    so: { name: 'Stochastic Optimization', group: 'Domain', unit: '%', better: 'higher' },
    doOpt: { name: 'Dynamic Optimization', group: 'Domain', unit: '%', better: 'higher' },
    oc: { name: 'Optimal Control', group: 'Domain', unit: '%', better: 'higher' },
    go: { name: 'Game Optimization', group: 'Domain', unit: '%', better: 'higher' },
    easy: { name: 'Easy', group: 'Difficulty', unit: '%', better: 'higher' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%', better: 'higher' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  aliases: {
    'Internlm3-8B-instruct': 'internlm3-8b',
    'Ministral3-8B-Instruct': 'ministral-3-8b-instruct',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Qwen3-Coder-30B': 'qwen3-coder-30b-a3b-instruct',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'GPT-OSS-120B': 'gpt-oss-120b',
    'Claude-4.5-Sonnet': 'claude-sonnet-4-5',
    'o3': 'o3',
    'o4-mini': 'o4-mini',
    'GPT-5.2': 'gpt-5-2',
    'Gemini-3-Flash': 'gemini-3-flash',
    'Gemini-3-Pro': 'gemini-3-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxSpanTables(html).find((t) => /Table 3/i.test(t.caption) && /OptiVerse/i.test(t.caption));
    if (!tbl) throw new Error('OptiVerse Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Large Language Model|Open-Source|Closed-Source)/i.test(raw)) continue;
      const avg = firstNum(r[10]);
      if (avg === undefined) continue;

      let model = guardSnapshot(raw);
      let setting: string | undefined;

      if (/^Qwen3-8B-Instruct$/i.test(raw)) {
        model = 'Qwen3-8B';
        setting = 'non-thinking';
      } else if (/^Qwen3-8B-Thinking$/i.test(raw)) {
        model = 'Qwen3-8B';
        setting = 'thinking';
      } else if (/^Qwen3-(30B|235B)-(Instruct|Thinking)$/i.test(raw)) {
        // Paper cites Apr 2025 Qwen3 technical report without specifying Apr 2025 vs Jul 2025 (2507) snapshot
        model = `${raw} (snapshot unspecified)`;
      } else if (/^DeepSeek-V3\.2-Chat$/i.test(raw)) {
        model = 'DeepSeek-V3.2';
        setting = 'non-thinking';
      } else if (/^DeepSeek-V3\.2-Reasoner$/i.test(raw)) {
        model = 'DeepSeek-V3.2';
        setting = 'thinking';
      }

      const metrics: Record<string, number> = {};
      const keys = ['mp', 'co', 'so', 'doOpt', 'oc', 'go', 'easy', 'medium', 'hard'];
      keys.forEach((k, idx) => {
        const v = firstNum(r[idx + 1]);
        if (v !== undefined) metrics[k] = v;
      });

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
