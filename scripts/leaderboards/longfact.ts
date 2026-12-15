// LongFact evaluates long-form factual accuracy of LLMs across 38 topics using Search-Augmented Factuality Evaluator (SAFE).
// Reads Table 2 (LongFact-Objects, 250 prompts) from the Google DeepMind arXiv HTML paper, reporting unsupported claim rate (100 - Precision, %, lower is better) with SAFE Precision and F1@K in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2403.18802';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'longfact',
  url: 'https://arxiv.org/abs/2403.18802',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Claim-level unsupported (hallucination) rate (100 minus SAFE Precision, %, lower is better) on 250 LongFact-Objects prompts from Table 2, with SAFE Precision, F1@64, and F1@178 in stats.',
  stats: {
    precision: { name: 'SAFE Precision', unit: '%', better: 'higher' },
    f1At64: { name: 'SAFE F1@64', unit: '%', better: 'higher' },
    f1At178: { name: 'SAFE F1@178', unit: '%', better: 'higher' },
    supported: { name: 'Supported facts per response', unit: 'score', better: 'higher' },
    notSupported: { name: 'Not-supported facts per response', unit: 'score', better: 'lower' },
  },
  aliases: {
    'Gemini-Pro': 'gemini-1-0-pro',
    'Claude-3-Opus': 'claude-3-opus',
    'Claude-3-Sonnet': 'claude-3-sonnet',
    'Claude-3-Haiku': 'claude-3-haiku',
    'Claude-2.1': 'claude-2-1',
    'Claude-2.0': 'claude-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.[0] === 'Model' && t[1]?.includes('Prec') && t[1]?.some((c) => /F_\{1\}@178|F1@178/i.test(c)),
    );
    if (!table) throw new Error('LongFact Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').trim();
      const s = num(r[1]);
      const ns = num(r[2]);
      const prec = num(r[4]);
      const f64 = num(r[7]);
      const f178 = num(r[8]);
      if (!model || prec === undefined) continue;
      const metrics: Record<string, number> = { precision: prec };
      if (f64 !== undefined) metrics.f1At64 = f64;
      if (f178 !== undefined) metrics.f1At178 = f178;
      if (s !== undefined) metrics.supported = s;
      if (ns !== undefined) metrics.notSupported = ns;
      rows.push({
        model,
        score: r2(100 - prec),
        metrics,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
