// OpenClaw Arena (CUHK VNLab): personal AI agent benchmark across 40 real-world personal productivity tasks.
// Reads the inline model leaderboard array on openclaw-arena.github.io without executing JS.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://openclaw-arena.github.io/';

interface Entry {
  model: string;
  score: number;
  tasks?: string;
}

const board: Leaderboard = {
  benchmark: 'openclaw-arena-cuhk',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly by CUHK VNLab on GitHub Pages with robots.txt allowing all paths.',
  stats: {
    tasksEvaluated: { name: 'Tasks evaluated', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const m = html.match(/const models\s*=\s*(\[[\s\S]*?\]);/);
    if (!m) throw new Error('OpenClaw Arena models array missing');
    // Normalize single-quoted JS object literals into JSON without executing JS
    const jsonText = m[1]
      .replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":')
      .replace(/'([^']*)'/g, (_, s: string) => JSON.stringify(s))
      .replace(/,(\s*[\]}])/g, '$1');
    const items = JSON.parse(jsonText) as Entry[];

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      if (!item.model || typeof item.score !== 'number' || !Number.isFinite(item.score)) continue;
      const done = item.tasks?.match(/^(\d+)\s*\/\s*(\d+)$/);
      const metrics = done ? { tasksEvaluated: Number(done[1]) } : undefined;
      rows.push({
        model: guardFrontierSnapshot(item.model),
        score: item.score * 100,
        metrics,
      });
    }
    return checkedRows(rows, 10, 'OpenClaw Arena');
  },
};

export default board;
