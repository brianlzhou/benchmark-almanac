// Qwen Forced Alignment evaluates word and character timestamp prediction using Accumulated Average Shift (AAS, ms, lower is better) against MFA and human reference alignments.
// Table 9 Human-labeled mean AAS (4 common conditions) is the headline, with MFA-labeled Raw mean AAS (5 European languages) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2601.21337';

const HUMAN_SPLITS: [string, string][] = [
  ['Raw', 'raw'],
  ['Raw-Noisy', 'rawNoisy'],
  ['Concat-60s', 'concat60s'],
  ['Concat-300s', 'concat300s'],
];
const EURO_LANGS = ['English', 'French', 'German', 'Italian', 'Spanish'] as const;

const board: Leaderboard = {
  benchmark: 'forced-alignment-qwen',
  static: 'paper',
  url: 'https://arxiv.org/abs/2601.21337',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2601.21337 with robots.txt allowing HTML access.',
  headline: 'Mean Accumulated Average Shift (AAS, ms, lower is better) across the four Human-labeled conditions from Table 9, with MFA-labeled Raw mean across five European languages in stats.',
  parts: {
    raw: { name: 'Human-labeled Raw', unit: 'score', better: 'lower' },
    rawNoisy: { name: 'Human-labeled Raw-Noisy', unit: 'score', better: 'lower' },
    concat60s: { name: 'Human-labeled Concat-60s', unit: 'score', better: 'lower' },
    concat300s: { name: 'Human-labeled Concat-300s', unit: 'score', better: 'lower' },
  },
  stats: {
    mfaRawMean: { name: 'MFA-labeled Raw mean (5 European languages)', unit: 'ms', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      (tbl) => tbl[0]?.includes('Qwen3-ForcedAligner-0.6B') && tbl.some((r) => r[0] === 'Human-Labeled'),
    );
    if (!t) throw new Error('Qwen3-ForcedAligner Table 9 not found');

    const models = t[0].slice(1);
    const rawStart = t.findIndex((r) => r[0] === 'MFA-Labeled Raw');
    const concatStart = t.findIndex((r) => r[0] === 'MFA-Labeled Concat-300s');
    const humanStart = t.findIndex((r) => r[0] === 'Human-Labeled');
    if (rawStart < 0 || concatStart < 0 || humanStart < 0) {
      throw new Error('Forced alignment sections not found in Table 9');
    }

    const mfaRawSlice = t.slice(rawStart + 1, concatStart);
    const humanSlice = t.slice(humanStart + 1);

    const mfaMap = new Map<string, number>();
    for (let m = 0; m < models.length; m++) {
      const vals: number[] = [];
      for (const lang of EURO_LANGS) {
        const r = mfaRawSlice.find((row) => row[0] === lang);
        const v = r ? num(r[m + 1]) : undefined;
        if (v !== undefined) vals.push(v);
      }
      if (vals.length === EURO_LANGS.length) {
        mfaMap.set(models[m], Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let m = 0; m < models.length; m++) {
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [split, key] of HUMAN_SPLITS) {
        const r = humanSlice.find((row) => row[0] === split);
        const v = r ? num(r[m + 1]) : undefined;
        if (v !== undefined) {
          vals.push(v);
          metrics[key] = v;
        }
      }
      if (vals.length === HUMAN_SPLITS.length) {
        const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
        const mfa = mfaMap.get(models[m]);
        if (mfa !== undefined) metrics.mfaRawMean = mfa;
        rows.push({
          model: models[m],
          score: mean,
          metrics,
        });
      }
    }
    return checked(rows, 3);
  },
};

export default board;
