import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/AIPS-UofT/Stargazer';
const FEED = 'https://raw.githubusercontent.com/AIPS-UofT/Stargazer/main/README.md';

export default {
  benchmark: 'stargazer-astro',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official evaluation table in the AIPS-UofT Stargazer GitHub repository README.',
  headline: 'Task-weighted verified model-fitting accuracy (%) across 100 synthetic astrophysical tasks (20 Easy, 40 Medium, 40 Hard) from the official repository README, with Real (20) accuracy in stats.',
  aliases: {
    'o3-mini': 'o3-mini',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5.2': 'gpt-5-2',
    'Kimi-K2.5': 'kimi-k2-5',
    'Qwen-3.5-Plus': 'qwen3-5-plus',
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'Claude-Sonnet-4.6': 'claude-sonnet-4-6',
    'GPT-5.3-codex': 'gpt-5-3-codex',
  },
  parts: {
    easy: 'Easy (20 tasks)',
    medium: 'Medium (40 tasks)',
    hard: 'Hard (40 tasks)',
  },
  stats: {
    easyTokenBudget: { name: 'Easy tier token budget', unit: 'tokens' },
    easyTimeBudget: { name: 'Easy tier time budget', unit: 'seconds' },
    easySubmissionLimit: { name: 'Easy tier submission limit', unit: 'count' },
    mediumTokenBudget: { name: 'Medium tier token budget', unit: 'tokens' },
    mediumTimeBudget: { name: 'Medium tier time budget', unit: 'seconds' },
    mediumSubmissionLimit: { name: 'Medium tier submission limit', unit: 'count' },
    hardTokenBudget: { name: 'Hard tier token budget', unit: 'tokens' },
    hardTimeBudget: { name: 'Hard tier time budget', unit: 'seconds' },
    hardSubmissionLimit: { name: 'Hard tier submission limit', unit: 'count' },
    real20: { name: 'Real astrophysical observations (20 tasks)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const tbl = tables.find(
      (t) => /^Model$/i.test(t[0]?.[0] ?? '') && /^Easy$/i.test(t[0]?.[1] ?? '') && /^Hard$/i.test(t[0]?.[3] ?? ''),
    );
    if (!tbl) throw new Error('stargazer-astro: results table not found');
    // Keep each tier separate. The limits say nothing about usage or spending.
    const budgets = tables.find((t) => t[0]?.join('|') === 'Tier|Difficulty|# Tasks|Token Budget|Time Budget|Max Submissions');
    const limits: Record<string, number> = {};
    for (const [i, tier] of ['Easy', 'Medium', 'Hard'].entries()) {
      const row = budgets?.find((r) => r[0] === tier);
      if (!row || tbl[0][i + 1] !== tier || row[2] !== ['20', '40', '40'][i]) continue;
      const key = tier.toLowerCase();
      const tokens = row[3]?.match(/^(\d+)K$/);
      const seconds = row[4]?.match(/^(\d+) s$/);
      if (tokens) limits[key + 'TokenBudget'] = Number(tokens[1]) * 1000;
      if (seconds) limits[key + 'TimeBudget'] = Number(seconds[1]);
      if (/^\d+$/.test(row[5])) limits[key + 'SubmissionLimit'] = Number(row[5]);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').trim();
      const easy = num(r[1]);
      const med = num(r[2]);
      const hard = num(r[3]);
      if (!model || easy === undefined || med === undefined || hard === undefined) continue;
      if (/baseline/i.test(model)) continue;
      const weighted = Math.round(((20 * easy + 40 * med + 40 * hard) / 100) * 100) / 100;
      const metrics: Record<string, number> = { easy, medium: med, hard, ...limits };
      const real = num(r[4]); if (real !== undefined) metrics.real20 = real;
      rows.push({ model, score: weighted, metrics });
    }
    if (rows.length < 8) throw new Error(`stargazer-astro: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
