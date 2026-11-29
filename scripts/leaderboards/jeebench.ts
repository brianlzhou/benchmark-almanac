// JEEBench: Have LLMs Advanced Enough? A Challenging Problem Solving Benchmark (EMNLP 2023, arXiv:2305.15074).
// Reads Table 2 (aggregate scores by subject and question type across 515 IIT JEE Advanced problems) via paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.15074';

function splitSetting(raw: string): { model: string; setting?: string } {
  const s = raw.replace(/\s+/g, ' ').trim();
  const m = s.match(/^(GPT-4)\s*\+\s*(.+)$/i);
  if (m) return { model: m[1], setting: m[2].replace(/^\(([^)]+)\)/, '$1').trim() };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'jeebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2305.15074',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall score (%) across 515 IIT JEE Advanced problems in mathematics, physics, and chemistry (Table 2).',
  parts: {
    chemistry: { name: 'Chemistry', group: 'Subject', unit: '%' },
    mathematics: { name: 'Mathematics', group: 'Subject', unit: '%' },
    physics: { name: 'Physics', group: 'Subject', unit: '%' },
    integer: { name: 'Integer', group: 'Question type', unit: '%' },
    singleCorrect: { name: 'Single-correct MCQ', group: 'Question type', unit: '%' },
    multiCorrect: { name: 'Multi-correct MCQ', group: 'Question type', unit: '%' },
    numeric: { name: 'Numeric', group: 'Question type', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /score obtained by various open-source and proprietary models on JEEBench/i.test(text(f)));
    if (!fig) throw new Error('JEEBench Table 2 missing');

    const keys = ['chemistry', 'mathematics', 'physics', 'integer', 'singleCorrect', 'multiCorrect', 'numeric'] as const;
    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 9 || /^Chemistry$/i.test(c[1]) || /^Random$/i.test(c[0])) continue;
      const total = num(c[8]);
      if (!c[0].trim() || total === undefined) continue;
      const { model, setting } = splitSetting(c[0]);
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = num(c[1 + idx]);
        if (v !== undefined) metrics[k] = Math.round(v * 1000) / 10;
      });
      rows.push({
        model,
        score: Math.round(total * 1000) / 10,
        setting,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`JEEBench expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
