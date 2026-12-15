// RGB (arXiv:2309.01431, Tables 1, 3, and 5): Retrieval-Augmented Generation Benchmark evaluating
// noise robustness, negative rejection, and information integration across English and Chinese for 6 LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2309.01431';
const r2 = (v: number) => Math.round(v * 100) / 100;
const cleanName = (s: string) => s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'rgb',
  static: 'paper',
  url: 'https://arxiv.org/abs/2309.01431',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean noise robustness accuracy (%) across noise ratios 0 to 0.8 in English and Chinese from Table 1, with negative rejection (Table 3) and information integration (Table 5) in parts.',
  parts: {
    noiseEn: 'Noise Robustness (EN)',
    noiseZh: 'Noise Robustness (ZH)',
    negRejEn: 'Negative Rejection (EN, Rej*)',
    negRejZh: 'Negative Rejection (ZH, Rej*)',
    infoIntEn: 'Information Integration (EN)',
    infoIntZh: 'Information Integration (ZH)',
  },
  aliases: {
    'ChatGLM2-6B': 'chatglm2-6b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const tNoise = grids.find((t) => t.length === 8 && t[0]?.length === 11 && /Noise Ratio/i.test(t[1]?.[0] ?? ''));
    const tRej = grids.find((t) => t.length === 8 && t[0]?.length === 5 && /Languages/i.test(t[0]?.[0] ?? ''));
    const tInt = grids.find((t) => t.length === 8 && t[0]?.length === 7 && /Noise Ratio/i.test(t[1]?.[0] ?? ''));
    if (!tNoise || !tRej || !tInt) throw new Error('RGB Tables 1, 3, or 5 not found');

    const rejMap = new Map<string, { en: number; zh: number }>();
    for (const r of tRej.slice(2)) {
      const m = cleanName(r[0] ?? '');
      const en = num(r[2]);
      const zh = num(r[4]);
      if (m && en !== undefined && zh !== undefined) rejMap.set(m, { en, zh });
    }
    const intMap = new Map<string, { en: number; zh: number }>();
    for (const r of tInt.slice(2)) {
      const m = cleanName(r[0] ?? '');
      const enVals = [num(r[1]), num(r[2]), num(r[3])];
      const zhVals = [num(r[4]), num(r[5]), num(r[6])];
      if (m && enVals.every((v) => v !== undefined) && zhVals.every((v) => v !== undefined)) {
        intMap.set(m, {
          en: r2((enVals[0]! + enVals[1]! + enVals[2]!) / 3),
          zh: r2((zhVals[0]! + zhVals[1]! + zhVals[2]!) / 3),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tNoise.slice(2)) {
      const raw = cleanName(r[0] ?? '');
      const enVals = [1, 2, 3, 4, 5].map((i) => num(r[i]));
      const zhVals = [6, 7, 8, 9, 10].map((i) => num(r[i]));
      if (!raw || enVals.some((v) => v === undefined) || zhVals.some((v) => v === undefined)) continue;
      const noiseEn = r2((enVals as number[]).reduce((a, b) => a + b, 0) / 5);
      const noiseZh = r2((zhVals as number[]).reduce((a, b) => a + b, 0) / 5);
      const model = raw === 'ChatGPT' ? 'ChatGPT (snapshot unspecified)' : raw;
      const metrics: Record<string, number> = { noiseEn, noiseZh };
      const rej = rejMap.get(raw);
      if (rej) {
        metrics.negRejEn = rej.en;
        metrics.negRejZh = rej.zh;
      }
      const intg = intMap.get(raw);
      if (intg) {
        metrics.infoIntEn = intg.en;
        metrics.infoIntZh = intg.zh;
      }
      rows.push({
        model,
        score: r2((noiseEn + noiseZh) / 2),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
