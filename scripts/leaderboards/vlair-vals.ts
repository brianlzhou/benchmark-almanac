// Vals Legal AI Report (VLAIR, Feb 2025): vendor legal AI systems evaluated across seven legal tasks.
// The overall score is the unweighted mean across the tasks each system completed (reported as task scores in Table 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://www.vals.ai/industry-reports/vlair-2-27-25';

const board: Leaderboard = {
  benchmark: 'vlair-vals',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public industry report published on vals.ai; robots.txt allows the page and scores are credited to Vals AI.',
  headline: 'Unweighted mean of the tasks each legal AI system was evaluated on in the report table.',
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find((tbl) => tbl[0]?.some((c) => c.text.includes('CoCounsel')));
    if (!t) throw new Error('Missing VLAIR results table');
    const systems = t[0].slice(1).map((c) => c.text.trim());
    const taskRows = t.slice(1).filter((r) => r[0]?.text && !/average/i.test(r[0].text));
    const parts: Record<string, { name: string; group: string }> = {};
    const stats: NonNullable<Leaderboard['stats']> = {};
    const out: LeaderboardRow[] = [];
    for (let col = 0; col < systems.length; col++) {
      const name = systems[col];
      if (!name || /baseline|average/i.test(name)) continue;
      const metrics: Record<string, number> = {};
      const vals: number[] = [];
      for (const r of taskRows) {
        const task = r[0].text.trim();
        const key = task.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        const v = num(r[col + 1]?.text);
        if (v === undefined) continue;
        parts[key] = { name: task, group: 'Task' };
        metrics[key] = v;
        // The report prints a ± value for each measured task. Preserve it
        // verbatim in percentage points. No confidence level or endpoints are inferred.
        const pair = r[col + 1].text.trim().match(/^(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*\*?$/);
        if (!pair || Number(pair[1]) !== v) throw new Error('Unexpected VLAIR error bar for ' + name + ' / ' + task);
        metrics[key + 'Margin'] = Number(pair[2]);
        stats[key + 'Margin'] = { name: task + ' (published ± in percentage points)', unit: '%',
          note: 'The report describes error bars without specifying a confidence level for this table.' };
        vals.push(v);
      }
      if (!vals.length) continue;
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      out.push({ model: name, score: mean, date: '2025-02-27', metrics });
    }
    board.parts = parts;
    board.stats = stats;
    if (out.length < 3) throw new Error(`Expected at least 3 VLAIR systems, got ${out.length}`);
    return out;
  },
};

export default board;
