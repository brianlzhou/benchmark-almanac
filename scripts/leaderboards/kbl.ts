// KBL (Korean Benchmark for Law) evaluates LLMs on Korean legal knowledge, legal reasoning, and the 2024 Korean Bar Exam.
// Reads Table 2 from the KBL arXiv HTML paper using flatPaperTables, taking the unweighted mean (%) of Knowledge, Reasoning, and Bar Exam averages as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2410.08731';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'kbl',
  url: 'https://arxiv.org/abs/2410.08731',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of Knowledge (AVG K), Reasoning (AVG R), and Bar Exam 2024 (AVG B) accuracy (%) across zero-shot models from Table 2.',
  parts: {
    knowledge: 'Knowledge (AVG K)',
    reasoning: 'Reasoning (AVG R)',
    barExam: 'Bar Exam 2024 (AVG B)',
  },
  aliases: {
    'Qwen2-7b': 'qwen2-7b-instruct',
    'Qwen2-72b': 'qwen2-72b',
    'Claude-3-sonnet': 'claude-3-sonnet',
    'Claude-3-opus': 'claude-3-opus',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Name' && t[1]?.includes('AVG K') && t[1]?.includes('AVG R') && t[1]?.includes('AVG B'),
    );
    if (!table) throw new Error('KBL Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Most frequent$/i.test(raw) || /\+/.test(raw)) continue;
      const model = raw.replace(/\s*\(solar\)/i, '').replace(/\s+[a-k]$/, '').trim();
      const knowledge = num(r[1]);
      const reasoning = num(r[9]);
      const barExam = num(r[14]);
      if (!model || knowledge === undefined || reasoning === undefined || barExam === undefined) continue;
      rows.push({
        model,
        score: r2((knowledge + reasoning + barExam) / 3),
        metrics: { knowledge, reasoning, barExam },
      });
    }
    return checked(rows, 11);
  },
};

export default board;
