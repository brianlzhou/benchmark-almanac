// CEFR Adherence Benchmark: mean score (0-1) from the author's DEV.to benchmark write-up (local + Kaggle tables).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://dev.to/astra_k/can-an-ai-tutor-stay-at-the-learners-level-270k';

const board: Leaderboard = {
  benchmark: 'cefr-adherence-benchmark',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public benchmark write-up on dev.to; robots.txt allows articles and scores are credited to the author.',
  aliases: {
    'Qwen3.5-2B-4bit': 'qwen3-5-2b',
    'Qwen3.5-9B-4bit': 'qwen3-5-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const ts = tables(html);
    const date = html.match(/<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/)?.[1] ?? '2026-10-10';
    const rows: LeaderboardRow[] = [];
    for (const t of ts) {
      const sizeIdx = t[0]?.findIndex(c => c.text === 'Parameters') ?? -1;
      const scoreIdx = t[0]?.findIndex((c) => c.text === 'Mean score') ?? -1;
      if (scoreIdx < 1) continue;
      for (const r of t.slice(1)) {
        const model = r[0]?.text.trim();
        const score = num(r[scoreIdx]?.text);
        if (!model || score === undefined) continue;
        const size = r[sizeIdx]?.text.match(/^(\d+(?:\.\d+)?)B$/);
        rows.push({ model, score, date, ...(size ? { params: Number(size[1]) } : {}) });
      }
    }
    if (rows.length < 3) throw new Error(`Expected at least 3 CEFR Adherence rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
