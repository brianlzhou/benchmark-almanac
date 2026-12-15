// The source reports no overall score. The headline is the plain mean of the 8 primary Korean task metrics, computed by this importer.
// Reads the Baseline Scores table from the official KLUE-benchmark/KLUE README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/KLUE-benchmark/KLUE/main/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'klue',
  url: 'https://github.com/KLUE-benchmark/KLUE',
  feed: FEED,
  static: 'paper',
  terms: 'Public baseline scores published by the KLUE authors in the KLUE-benchmark/KLUE repository on GitHub (CC BY-SA 4.0).',
  headline: 'The README reports no overall score, so this is the plain mean of the eight primary task metrics (TC F1, STS F1, NLI accuracy, NER entity F1, RE F1, DP LAS, MRC EM, and DST JGA).',
  parts: {
    tc: 'TC (F1)',
    sts: 'STS (F1)',
    nli: 'NLI (Acc)',
    ner: 'NER (Entity F1)',
    re: 'RE (F1)',
    dp: 'DP (LAS)',
    mrc: 'MRC (EM)',
    dst: 'DST (JGA)',
  },
  stats: {
    stsPearson: { name: 'STS Pearson r', unit: '%', better: 'higher' },
    nerCharF1: { name: 'NER Char F1', unit: '%', better: 'higher' },
    reAuprc: { name: 'RE AUPRC', unit: '%', better: 'higher' },
    dpUas: { name: 'DP UAS', unit: '%', better: 'higher' },
    mrcRouge: { name: 'MRC ROUGE', unit: '%', better: 'higher' },
    dstSlotF1: { name: 'DST Slot F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'TC' && t[0]?.includes('NLI'));
    if (!table) throw new Error('KLUE Baseline Scores table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = r[0]?.replace(/_/g, '').trim();
      if (!model || r.length < 15) continue;
      const clean = (i: number) => num(r[i]?.replace(/_/g, ''));
      const tc = clean(1), stsP = clean(2), sts = clean(3), nli = clean(4);
      const ner = clean(5), nerChar = clean(6), re = clean(7), reAup = clean(8);
      const dpUas = clean(9), dp = clean(10), mrc = clean(11), mrcR = clean(12);
      const dst = clean(13), dstSlot = clean(14);
      const primary = [tc, sts, nli, ner, re, dp, mrc, dst];
      if (primary.some((v) => v === undefined)) continue;
      const score = r2((primary as number[]).reduce((a, b) => a + b, 0) / 8);
      const metrics: Record<string, number> = {
        tc: tc!, sts: sts!, nli: nli!, ner: ner!, re: re!, dp: dp!, mrc: mrc!, dst: dst!,
      };
      if (stsP !== undefined) metrics.stsPearson = stsP;
      if (nerChar !== undefined) metrics.nerCharF1 = nerChar;
      if (reAup !== undefined) metrics.reAuprc = reAup;
      if (dpUas !== undefined) metrics.dpUas = dpUas;
      if (mrcR !== undefined) metrics.mrcRouge = mrcR;
      if (dstSlot !== undefined) metrics.dstSlotF1 = dstSlot;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
