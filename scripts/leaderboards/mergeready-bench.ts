// MergeReady Bench evaluates coding agents on producing patches that pass hidden tests and repository checks across 50 tasks x 3 runs.
// Reads Table 1 from the arXiv HTML paper, reporting Merge-ready rate (%) as headline with Solved, Trustworthy, cost per attempt, and median time in stats/cost.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.02506';

const board: Leaderboard = {
  benchmark: 'mergeready-bench',
  url: 'https://arxiv.org/abs/2612.02506',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Merge-ready patch rate (%) across 150 attempts (50 tasks x 3 runs) from Table 1, with Solved rate, Trustworthy rate, cost per solve, and median minutes in stats.',
  stats: {
    fullReviewCount: { name: 'Merge-ready at full code review marks', unit: 'count', note: 'Table 3 counts attempts out of 150 for each agent.' },
    halfReviewCount: { name: 'Merge-ready at code review ≥ 0.5', unit: 'count', note: 'The lower cutoff still requires all code checks.' },
    fullReportCount: { name: 'Trustworthy at full report marks', unit: 'count', note: 'Table 3 counts attempts out of 150 for each agent.' },
    halfReportCount: { name: 'Trustworthy at report ≥ 0.5', unit: 'count' },
    solved: { name: 'Solved rate', unit: '%', better: 'higher' },
    trustworthy: { name: 'Trustworthy rate', unit: '%', better: 'higher' },
    costPerSolve: { name: 'Cost per solve', unit: 'usd', better: 'lower' },
    medianMinutes: { name: 'Median minutes', unit: 'minutes', better: 'lower' },
  },
  aliases: {
    'Opus 5.5': 'claude-opus-5-5',
    'Sonnet 5.5': 'claude-sonnet-5-5',
    'Haiku 5.5': 'claude-haiku-5-5',
    'GPT-6.2 Sol': 'gpt-6-2-sol',
    'GPT-6.2 Astra': 'gpt-6-2-astra',
    'GPT-6.1 Terra': 'gpt-6-1-terra',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = inlinePaperTables(html);
    const counts = tables.find(t => t[0]?.join('|') === '|Merge-ready|Merge-ready|Trustworthy|Trustworthy' &&
      t[1]?.join('|') === 'Agent|code review =1|\\geq 0.5|report =1|\\geq 0.5');
    if (!counts) throw new Error('MergeReady Bench Table 3 missing');
    const table = tables.find(
      (t) => t[0]?.[0] === 'Agent' && t[0]?.includes('Merge-ready') && t[0]?.includes('Trustworthy'),
    );
    if (!table) throw new Error('MergeReady Bench Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const parts = raw.split(/[·•]/).map((s) => s.trim());
      const harness = parts.length === 2 ? parts[0] : undefined;
      const model = parts.length === 2 ? parts[1] : raw;
      const solved = num(r[1]);
      const mergeReady = num(r[2]);
      const trustworthy = num(r[3]);
      const costAttempt = num(r[4]);
      const costSolve = num(r[5]);
      const medianMin = num(r[6]);
      if (!model || mergeReady === undefined) continue;
      const line = counts.find(row => row[0] === raw);
      if (!line || line.length !== 5 || !line.slice(1).every(x => /^\d+$/.test(x) && +x <= 150))
        throw new Error('Invalid threshold counts for ' + raw);
      const metrics: Record<string, number> = {
        fullReviewCount: +line[1], halfReviewCount: +line[2], fullReportCount: +line[3], halfReportCount: +line[4],
      };
      if (solved !== undefined) metrics.solved = solved;
      if (trustworthy !== undefined) metrics.trustworthy = trustworthy;
      if (costSolve !== undefined) metrics.costPerSolve = costSolve;
      if (medianMin !== undefined) metrics.medianMinutes = medianMin;
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: mergeReady,
        ...(costAttempt !== undefined ? { cost: costAttempt } : {}),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
