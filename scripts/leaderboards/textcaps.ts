// TextCaps (arXiv:2003.12462, Table 1): image captioning with reading comprehension on TextCaps
// validation set, reporting CIDEr score (higher is better) with BLEU-4, METEOR, ROUGE-L, and SPICE in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2003.12462';

const board: Leaderboard = {
  benchmark: 'textcaps',
  static: 'paper',
  url: 'https://arxiv.org/abs/2003.12462',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'CIDEr score on TextCaps validation set from Table 1 (higher is better), with BLEU-4, METEOR, ROUGE-L, and SPICE in stats.',
  stats: {
    testBleu4: { name: 'Test BLEU-4', unit: 'score', better: 'higher' },
    testMeteor: { name: 'Test METEOR', unit: 'score', better: 'higher' },
    testRougeL: { name: 'Test ROUGE-L', unit: 'score', better: 'higher' },
    testSpice: { name: 'Test SPICE', unit: 'score', better: 'higher' },
    testCider: { name: 'Test CIDEr', unit: 'score', better: 'higher' },
    testHuman: { name: 'Test human evaluation', unit: 'score', note: 'Mean human score on a 1–5 scale.', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    spice: { name: 'SPICE', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 20 && /TextCaps validation set metrics/i.test(t[0]?.join(' ') ?? '') && t[1]?.[1] === 'Method');
    if (!tbl) throw new Error('TextCaps Table 1 not found');
    const testStart = tbl.findIndex(r => /TextCaps test set metrics/i.test(r.join(' ')));
    if (testStart < 0 || tbl[testStart + 1]?.slice(3, 9).join('|') !== 'B-4|M|R|S|C|H') throw new Error('TextCaps test header changed');
    const tests = tbl.slice(testStart + 2).filter(r => /^\d+$/.test(r[0]) && r[1] !== 'Human');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      if (/TextCaps test set metrics/i.test(r.join(' '))) break;
      const idx = (r[0] ?? '').trim();
      if (!/^\d+$/.test(idx)) continue;
      const model = (r[1] ?? '').replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '').replace(/\s+/g, ' ').trim();
      const trainedOn = (r[2] ?? '').trim();
      const cider = num(r[7]);
      if (!model || cider === undefined) continue;
      const metrics: Record<string, number> = {};
      const b4 = num(r[3]); if (b4 !== undefined) metrics.bleu4 = b4;
      const mt = num(r[4]); if (mt !== undefined) metrics.meteor = mt;
      const rl = num(r[5]); if (rl !== undefined) metrics.rougeL = rl;
      const sp = num(r[6]); if (sp !== undefined) metrics.spice = sp;
      const test = tests.find(tr => tr[1] === r[1] && tr[2] === r[2]);
      if (test) {
        ['testBleu4', 'testMeteor', 'testRougeL', 'testSpice', 'testCider', 'testHuman'].forEach((key, i) => {
          const value = num(test[3 + i]);
          if (value === undefined) throw new Error('Missing TextCaps test metric');
          metrics[key] = value;
        });
      }
      rows.push({
        model,
        ...(trainedOn ? { setting: `Trained on ${trainedOn}` } : {}),
        score: cider,
        metrics,
      });
    }
    if (rows.filter(row => row.metrics?.testCider !== undefined).length !== 4) throw new Error('Unexpected TextCaps test rows');
    return checked(rows, 14);
  },
};

export default board;
