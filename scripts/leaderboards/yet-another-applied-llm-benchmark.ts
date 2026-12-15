// Yet Another Applied LLM Benchmark (Nicholas Carlini).
// Parses the official evaluation examples grid header, which lists each evaluated model and its overall pass rate (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://nicholas.carlini.com/writing/2024/evaluation_examples/index.html';

const board: Leaderboard = {
  benchmark: 'yet-another-applied-llm-benchmark',
  url: URL,
  feed: `${URL} (static HTML evaluation grid header)`,
  terms: 'Public evaluation grid published by Nicholas Carlini; robots.txt allows this path.',
  aliases: {
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL))[0];
    if (!t || !t[0] || t[0].length < 4) throw new Error('Carlini evaluation grid header not found');
    const rows: LeaderboardRow[] = [];
    for (const cell of t[0].slice(1)) {
      const m = cell.text.match(/^(.+?)\s*\((\d+(?:\.\d+)?)%\)$/);
      if (!m) continue;
      const score = Number(m[2]);
      if (!Number.isFinite(score)) continue;
      rows.push({
        model: guardAmbiguousModel(m[1]),
        score,
      });
    }
    if (rows.length < 4) throw new Error(`Carlini evaluation grid has only ${rows.length} models`);
    return rows;
  },
};

export default board;
