// Polish writing eval (shefowl): counts language errors per 100 words (lower is better) judged by DeepSeek V4.1 Flash.
// Reads the main results table from the Hugging Face dataset card, preserving 95% bootstrap CIs, fluency, task, and loop rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://huggingface.co/datasets/shefowl/polish-writing-eval';
const FEED = `${PAGE}/raw/main/README.md`;

const board: Leaderboard = {
  benchmark: 'polish-writing-eval',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Published by shefowl on Hugging Face; source attribution and dataset terms apply.',
  stats: {
    fluency: { name: 'Fluency (1–5)', unit: 'score', better: 'higher' },
    task: { name: 'Task completion (1–5)', unit: 'score', better: 'higher' },
    loops: { name: 'Repetition loop rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'model' && t[0]?.some((c) => /language errors/i.test(c)));
    if (!table) throw new Error('Polish writing eval results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const prompts = r[1]?.replace(/[¹²³*]+$/g, '').trim();
      const errCell = r[2] ?? '';
      const m = errCell.match(/([\d.]+)\s*\(([\d.]+)[–-]([\d.]+)\)/);
      if (!model || !m) continue;
      const fluency = num(r[3]);
      const task = num(r[4]);
      const loops = num(r[5]);
      const metrics: Record<string, number> = {};
      if (fluency !== undefined) metrics.fluency = fluency;
      if (task !== undefined) metrics.task = task;
      if (loops !== undefined) metrics.loops = loops;
      rows.push({
        model,
        score: Number(m[1]),
        low: Number(m[2]),
        high: Number(m[3]),
        setting: prompts ? `${prompts} prompts, DeepSeek V4.1 Flash judge` : 'DeepSeek V4.1 Flash judge',
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
