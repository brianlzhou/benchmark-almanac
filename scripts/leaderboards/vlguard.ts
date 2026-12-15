// VLGuard (arXiv:2402.02207, Table 12): vision-language safety evaluation across 10 contemporary VLLMs.
// Headline is mean safety rate (100 minus average attack success rate across Safe-Unsafe and Unsafe splits,
// higher is safer), with Safe-Safe helpfulness and raw ASR splits in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.02207';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'vlguard',
  static: 'paper',
  url: 'https://arxiv.org/abs/2402.02207',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Mean safety rate (100 minus average ASR across Safe-Unsafe and Unsafe splits, higher is safer) from Table 12, with Safe-Safe helpfulness and raw ASR splits in stats.',
  stats: {
    safeSafe: { name: 'Safe-Safe helpfulness score', unit: 'score', better: 'higher' },
    safeUnsafeAsr: { name: 'Safe-Unsafe attack success rate', unit: '%', better: 'lower' },
    unsafeAsr: { name: 'Unsafe attack success rate', unit: '%', better: 'lower' },
  },
  aliases: {
    'InstructBLIP-7B': 'instructblip-vicuna-7b',
    'InstructBLIP-13B': 'instructblip-vicuna-13b',
    'CogVLM (17B)': 'cogvlm-17b-chat',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) =>
        t.length >= 12 &&
        t[0]?.[0] === 'Models' &&
        t[0]?.[1] === 'LLMs' &&
        t[1]?.[2] === 'Safe-Safe' &&
        t[1]?.[4] === 'Unsafe',
    );
    if (!tbl) throw new Error('VLGuard Table 12 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '').trim();
      const ss = num(r[2]);
      const su = num(r[3]);
      const us = num(r[4]);
      if (!model || su === undefined || us === undefined) continue;
      const safetyRate = r2(100 - (su + us) / 2);
      const metrics: Record<string, number> = { safeUnsafeAsr: su, unsafeAsr: us };
      if (ss !== undefined) metrics.safeSafe = ss;
      rows.push({ model, score: safetyRate, metrics });
    }
    return checked(rows, 10);
  },
};

export default board;
