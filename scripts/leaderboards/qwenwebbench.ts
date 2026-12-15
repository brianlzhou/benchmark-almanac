// QwenWebBench (Qwen): bilingual front-end code generation Elo ratings from the Qwen3.6-27B and
// Qwen3.6-35B-A3B official Qwen article tables (same Elo pool: shared models Qwen3.5-27B, Gemma4-31B,
// and Qwen3.6-35B-A3B match identically across both tables).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://qwen.ai/blog?id=qwen3.6-27b';
const FEEDS = [
  'https://qwen.ai/api/v2/article/?language=en-US&path=qwen3.6-27b&type=qwen_ai',
  'https://qwen.ai/api/v2/article/?language=en-US&path=qwen3.6-35b-a3b&type=qwen_ai',
];

const board: Leaderboard = {
  benchmark: 'qwenwebbench',
  static: 'paper',
  url: PAGE,
  feed: `${FEEDS[0]} + qwen3.6-35b-a3b (QwenWebBench Elo row)`,
  headline: 'Multimodal-judged Elo rating across 7 front-end code generation categories in English and Chinese.',
  terms: 'Public Qwen release announcement tables. Benchmark Almanac credits the Qwen Team and links the source.',
  aliases: {
    'Claude 4.5 Opus': 'claude-opus-4-5',
    'Qwen3.6-35BA3B': 'qwen-3-6-35b-a3b',
    'Qwen3.5-35BA3B': 'qwen3-5-35b-a3b',
    'Gemma4-26BA4B': 'gemma-4-26b-a4b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const byModel = new Map<string, number>();
    for (const feed of FEEDS) {
      const data = await fetchJson<{ data?: { content?: string } }>(feed);
      const html = data.data?.content ?? '';
      const t = tables(html).find((tbl) => tbl.some((r) => r[0]?.text.trim() === 'QwenWebBench'));
      if (!t) throw new Error(`QwenWebBench table missing from ${feed}`);
      const row = t.find((r) => r[0]?.text.trim() === 'QwenWebBench')!;
      const header = t[0];
      for (let i = 1; i < row.length; i++) {
        const score = num(row[i]?.text);
        const rawModel = header[i]?.text.trim();
        if (!rawModel || score === undefined) continue;
        const model = rawModel.replace(/(\d+B)(A\d+B)$/i, '$1-$2');
        if (byModel.has(model) && byModel.get(model) !== score) {
          throw new Error(`QwenWebBench Elo mismatch for ${model}: ${byModel.get(model)} vs ${score}`);
        }
        byModel.set(model, score);
      }
    }
    const rows: LeaderboardRow[] = [...byModel.entries()].map(([model, score]) => ({ model, score }));
    if (rows.length < 6) throw new Error(`Expected >= 6 QwenWebBench rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
