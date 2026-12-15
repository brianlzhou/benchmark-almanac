// WebQuest (arXiv:2409.13711, Table 1): web screenshot visual QA benchmark across SingleScreen QA,
// MultiScreen QA, and Trace QA under zero-shot direct and chain-of-thought prompting, reporting plain
// unweighted mean Relaxed Accuracy (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.13711';
const r2 = (v: number) => Math.round(v * 100) / 100;

function normModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini Flash$/i.test(s)) return 'Gemini 1.5 Flash (snapshot unspecified)';
  if (/^GPT-4V$/i.test(s)) return 'GPT-4V (snapshot unspecified)';
  return s;
}

const board: Leaderboard = {
  benchmark: 'webquest',
  static: 'paper',
  url: 'https://arxiv.org/abs/2409.13711',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Relaxed Accuracy (%) across SingleScreen QA, MultiScreen QA, and Trace QA under direct and CoT prompting from Table 1.',
  parts: {
    singleScreen: 'SingleScreen QA',
    multiScreen: 'MultiScreen QA',
    traceQa: 'Trace QA',
  },
  aliases: {
    'Claude-3 Sonnet': 'claude-3-sonnet',
    'Claude-3 Opus': 'claude-3-opus',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length >= 10 && t[0]?.length === 7 && t[0]?.[0] === 'Model' && /SingleScreen QA/i.test(t[0]?.[1] ?? '') && /Trace QA/i.test(t[0]?.[5] ?? ''),
    );
    if (!tbl) throw new Error('WebQuest Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (r[0] === r[1]) continue;
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const model = normModel(raw);
      for (const [setting, c1, c2, c3] of [['no CoT', 1, 3, 5], ['CoT', 2, 4, 6]] as const) {
        const s1 = num(r[c1]);
        const s2 = num(r[c2]);
        const s3 = num(r[c3]);
        if (s1 === undefined || s2 === undefined || s3 === undefined) continue;
        rows.push({
          model,
          setting,
          score: r2((s1 + s2 + s3) / 3),
          metrics: { singleScreen: s1, multiScreen: s2, traceQa: s3 },
        });
      }
    }
    return checked(rows, 8);
  },
};

export default board;
