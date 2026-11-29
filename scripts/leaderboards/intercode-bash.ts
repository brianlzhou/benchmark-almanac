// InterCode-Bash: Interactive Bash coding in Docker containers (NeurIPS 2023).
// Reads the Bash leaderboard table from the official InterCode website.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://intercode-benchmark.github.io/';

function parseDate(raw: string): string | undefined {
  const m = raw.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return undefined;
  return `${m[3]}-${m[1]}-${m[2]}`;
}

const board: Leaderboard = {
  benchmark: 'intercode-bash',
  url: FEED,
  feed: FEED,
  aliases: {
    'CodeLlama-34B-INST': 'codellama-34b-instruct',
    'Llama-2-70B-Chat': 'llama-2-70b',
  },
  terms: 'The Princeton NLP InterCode authors publish this leaderboard at https://intercode-benchmark.github.io/.',
  headline: 'Task success rate (%) across 200 interactive Bash tasks in Docker containers.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const sec = html.match(/<div[^>]*id="Bash"[^>]*>([\s\S]*?)<\/table>/i)?.[1];
    if (!sec) throw new Error('InterCode Bash table missing');
    const rows: LeaderboardRow[] = [];
    for (const tr of sec.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]));
      if (cells.length < 4 || /Model/i.test(cells[0])) continue;
      const score = num(cells[3]);
      if (score === undefined) continue;
      const rawModel = cells[0].replace(/^[^\x20-\x7E]+\s*/, '').trim();
      const singleTurn = /\s0$/.test(rawModel);
      const model = singleTurn ? rawModel.replace(/\s0$/, '').trim() : rawModel;
      rows.push({
        model,
        score,
        date: parseDate(cells[1]),
        setting: singleTurn ? 'Single-turn (no feedback)' : 'Interactive multi-turn',
      });
    }
    if (rows.length < 10) throw new Error(`InterCode Bash expected at least 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
