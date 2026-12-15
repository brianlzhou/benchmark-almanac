// The source reports no overall score. The headline is the plain mean accuracy (%) across countries/regions per setting, computed by this importer.
// Reads Tables 10 (SAQ local language), 11 (SAQ English), and 12 (MCQ English) from the BLEnD arXiv HTML paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.09948';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'blend',
  url: 'https://arxiv.org/abs/2406.09948',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports per-country accuracies without an overall column, so this is the plain mean across countries/regions for each question setting.',
  aliases: {
    'Qwen1.5-72B': 'qwen1-5-72b',
    'Qwen1.5-32B': 'qwen1-5-32b',
    'Qwen1.5-14B': 'qwen1-5-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    // Find the three table pairs: SAQ Local (T[11]+T[12]), SAQ English (T[13]+T[14]), MCQ English (T[15]+T[16])
    const saqLocalA = all.find((t) => t[0]?.join('|') === '|US|GB|ES|MX|ID|CN|KR|DZ');
    const saqLocalB = all.find((t) => t[0]?.join('|') === '|GR|IR|KP|AZ|JB|AS|NG|ET');
    const saqEnA = all.find((t) => t[0]?.join('|') === '|CN|ID|ES|GR|MX|KR|AZ');
    const saqEnB = all.find((t) => t[0]?.join('|') === '|IR|DZ|AS|JB|KP|ET|NG');
    const mcqEnA = all.find((t) => t[0]?.join('|') === '|GB|US|CN|ES|MX|DZ|GR|KR');
    const mcqEnB = all.find((t) => t[0]?.join('|') === '|JB|IR|ID|AZ|KP|NG|AS|ET');
    if (!saqLocalA || !saqLocalB || !saqEnA || !saqEnB || !mcqEnA || !mcqEnB) {
      throw new Error('BLEnD result tables missing');
    }

    const parts: Record<string, string> = {};
    const rows: LeaderboardRow[] = [];

    const mergePair = (a: string[][], b: string[][], startIdx: number, setting: string) => {
      const colsA = a[0].slice(1);
      const colsB = b[0].slice(1);
      for (const c of [...colsA, ...colsB]) parts[c.toLowerCase()] = c;
      const mapB = new Map(b.slice(startIdx).map((r) => [r[0]?.trim(), r]));
      for (const ra of a.slice(startIdx)) {
        const model = ra[0]?.trim();
        if (!model) continue;
        const rb = mapB.get(model);
        if (!rb) continue;
        const metrics: Record<string, number> = {};
        const vals: number[] = [];
        colsA.forEach((c, i) => {
          const v = num(ra[i + 1]);
          if (v !== undefined) { metrics[c.toLowerCase()] = v; vals.push(v); }
        });
        colsB.forEach((c, i) => {
          const v = num(rb[i + 1]);
          if (v !== undefined) { metrics[c.toLowerCase()] = v; vals.push(v); }
        });
        if (vals.length < colsA.length + colsB.length) continue;
        rows.push({
          model,
          setting,
          score: r2(vals.reduce((x, y) => x + y, 0) / vals.length),
          metrics,
        });
      }
    };

    mergePair(saqLocalA, saqLocalB, 2, 'SAQ (local language)');
    mergePair(saqEnA, saqEnB, 1, 'SAQ (English)');
    mergePair(mcqEnA, mcqEnB, 1, 'MCQ (English)');
    this.parts = parts;
    return checked(rows, 45);
  },
};

export default board;
