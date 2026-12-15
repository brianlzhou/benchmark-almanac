// Where Did My Data Go: data-pipeline debugging benchmark, read from the author's DEV.to report.
// Headline score is "Correct and proven, with rules" (%). Cost per task is "$ per 1,000 investigations" / 1000.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://dev.to/olgabraginskaya/where-did-my-data-go-benchmarking-llms-as-data-pipeline-detectives-21kd';

const board: Leaderboard = {
  benchmark: 'where-did-my-data-go',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public benchmark write-up on dev.to; robots.txt allows articles and scores are credited to the author.',
  aliases: {
    'Qwen 3 Next 80B': 'qwen3-next-80b-a3b-instruct',
  },
  stats: {
    latency: { name: 'Seconds per investigation', unit: 'seconds', better: 'lower' },
    coldCaseGuesses: { name: 'Guesses on cold cases (no rules)', unit: '%', better: 'lower' },
    correctNoRules: { name: 'Correct (no rules)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl[0]?.some((c) => c.text.includes('Correct and proven')));
    if (!t) throw new Error('Missing Where Did My Data Go results table');
    const date = html.match(/<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/)?.[1] ?? '2026-10-10';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = num(r[5]?.text);
      if (!model || score === undefined) continue;
      const costPer1k = num(r[1]?.text);
      const metrics: Record<string, number> = {};
      const latency = num(r[2]?.text);
      const coldCaseGuesses = num(r[3]?.text);
      const correctNoRules = num(r[4]?.text);
      if (latency !== undefined) metrics.latency = latency;
      if (coldCaseGuesses !== undefined) metrics.coldCaseGuesses = coldCaseGuesses;
      if (correctNoRules !== undefined) metrics.correctNoRules = correctNoRules;
      rows.push({
        model,
        score,
        date,
        ...(costPer1k !== undefined ? { cost: costPer1k / 1000 } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Expected 5 Where Did My Data Go rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
