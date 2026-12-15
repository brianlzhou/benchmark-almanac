// LIBERO-Agent evaluates general-purpose agents controlling a simulated Panda arm across 30 perception, short-horizon and long-horizon manipulation tasks.
// Table 1 reports the 100-point Overall Performance Score, six component percentages, average time and token usage for 7 models, joined with Table 5 agent harnesses.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2609.39507';

const normKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

const board: Leaderboard = {
  benchmark: 'libero-agent',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.39507',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2609.39507 with robots.txt allowing HTML access.',
  parts: {
    judgAcc: { name: 'Judgment accuracy', group: 'Perception', unit: '%', better: 'higher' },
    taskSr: { name: 'Task success rate', group: 'Perception', unit: '%', better: 'higher' },
    shortEasySr: { name: 'Easy success rate', group: 'Short-horizon', unit: '%', better: 'higher' },
    shortHardSr: { name: 'Hard success rate', group: 'Short-horizon', unit: '%', better: 'higher' },
    longEasySc: { name: 'Easy stage completion', group: 'Long-horizon', unit: '%', better: 'higher' },
    longHardSc: { name: 'Hard stage completion', group: 'Long-horizon', unit: '%', better: 'higher' },
  },
  stats: {
    avgTime: { name: 'Average task time', unit: 'minutes', better: 'lower' },
    totalTokens: { name: 'Average tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t1 = ts.find((g) => g[0]?.[0] === 'Agent' && g[0]?.[7] === 'Overall' && g[1]?.[7] === 'Score');
    if (!t1) throw new Error('LIBERO-Agent Table 1 not found');

    const t5 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Agent harness');
    const harnesses = new Map<string, string>();
    if (t5) {
      for (const r of t5.slice(1)) {
        const m = (r[0] ?? '').trim();
        const h = [r[1], r[2]].map((x) => (x ?? '').trim()).filter(Boolean).join(' ');
        if (m && h) harnesses.set(normKey(m), h);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(2)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[7]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const parts: [string, number][] = [
        ['judgAcc', 1], ['taskSr', 2], ['shortEasySr', 3],
        ['shortHardSr', 4], ['longEasySc', 5], ['longHardSc', 6],
      ];
      for (const [k, i] of parts) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      const timeMin = num(r[8]);
      if (timeMin !== undefined) metrics.avgTime = timeMin;
      const tokMatch = (r[9] ?? '').trim().match(/^(\d+(?:\.\d+)?)M$/i);
      if (tokMatch) metrics.totalTokens = Math.round(Number(tokMatch[1]) * 1_000_000);
      const harness = harnesses.get(normKey(model));
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
