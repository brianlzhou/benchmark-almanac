// CodeAssistBench evaluates multi-turn chat-based code assistance on real GitHub repositories.
// Table 2 reports correctness rates and average conversation turns separately for Recent and All-Time repositories.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.10646';

const board: Leaderboard = {
  benchmark: 'codeassistbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.10646',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.10646 with robots.txt allowing HTML access.',
  aliases: {
    'ChatGPT 4.1 Mini': 'gpt-4-1-mini',
    'Haiku 3.5': 'claude-3-5-haiku',
    'Sonnet 3.7': 'claude-3-7-sonnet',
  },
  headline: 'The paper reports All-Time and Recent repository splits separately without a combined total, so this is the All-Time fully correct rate from Table 2, with Recent repositories in parts.',
  parts: {
    recentCorrect: { name: 'Recent repositories correct', unit: '%', better: 'higher' },
  },
  stats: {
    partiallyCorrectAll: { name: 'All-Time partially correct', unit: '%', better: 'higher' },
    partiallyCorrectRec: { name: 'Recent partially correct', unit: '%', better: 'higher' },
    incorrectAll: { name: 'All-Time incorrect', unit: '%', better: 'lower' },
    avgTurnsCorrectAll: { name: 'Average turns on All-Time correct', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.some((c) => c.includes('Correctness')) && g[2]?.[1] === 'Rec.');
    if (!t) throw new Error('CodeAssistBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[2]);
      if (!raw || score === undefined) continue;
      const thinking = /\(Think\)$/i.test(raw);
      const model = thinking ? raw.replace(/\s*\(Think\)$/i, '').trim() : raw;
      const metrics: Record<string, number> = {};
      const recentCorrect = num(r[1]);
      const partiallyCorrectRec = num(r[3]);
      const partiallyCorrectAll = num(r[4]);
      const incorrectAll = num(r[6]);
      const avgTurnsCorrectAll = num(r[8]);
      if (recentCorrect !== undefined) metrics.recentCorrect = recentCorrect;
      if (partiallyCorrectAll !== undefined) metrics.partiallyCorrectAll = partiallyCorrectAll;
      if (partiallyCorrectRec !== undefined) metrics.partiallyCorrectRec = partiallyCorrectRec;
      if (incorrectAll !== undefined) metrics.incorrectAll = incorrectAll;
      if (avgTurnsCorrectAll !== undefined) metrics.avgTurnsCorrectAll = avgTurnsCorrectAll;
      rows.push({
        model,
        ...(thinking ? { setting: 'Thinking' } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
