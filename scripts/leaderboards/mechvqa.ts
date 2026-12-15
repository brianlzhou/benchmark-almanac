import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/xiaofengShi/MechVQA';
const FEED = 'https://raw.githubusercontent.com/xiaofengShi/MechVQA/main/README.md';

export default {
  benchmark: 'mechvqa',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper evaluation table in the official xiaofengShi MechVQA GitHub repository README.',
  headline: 'Total mechanical engineering drawing QA accuracy (%) on MechVQA from the official repository README, with Recognition, Reasoning, and Judging in parts.',
  aliases: {
    'GPT-5': 'gpt-5',
    'Gemini-3-Pro-Preview': 'gemini-3-pro',
    'GLM-4.6V': 'glm-4-6v',
  },
  parts: {
    recognition: 'Recognition',
    reasoning: 'Reasoning',
    judging: 'Judging',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    // A checkpoint repository establishes weight availability, not a run log.
    const downloads = tables.find(t => t[0]?.[2] === 'ModelScope (recommended, full weights)');
    const fullWeights = new Set(downloads?.slice(1).filter(r => r[0] && r[2]?.endsWith('/' + r[0])).map(r => r[0]));
    const tbl = tables.find(
      (t) => /Recognition/i.test(t[0]?.[1] ?? '') && /Total/i.test(t[0]?.[4] ?? ''),
    );
    if (!tbl) throw new Error('mechvqa: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      const total = num(r[4]);
      if (!raw || total === undefined) continue;
      const metrics: Record<string, number> = {};
      const c1 = num(r[1]); if (c1 !== undefined) metrics.recognition = c1;
      const c2 = num(r[2]); if (c2 !== undefined) metrics.reasoning = c2;
      const c3 = num(r[3]); if (c3 !== undefined) metrics.judging = c3;
      rows.push({ model: raw, score: total, ...(fullWeights.has(raw) ? { open: true } : {}), metrics });
    }
    if (rows.length < 5) throw new Error(`mechvqa: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
