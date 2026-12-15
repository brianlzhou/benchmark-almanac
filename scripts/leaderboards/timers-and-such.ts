// Timers and Such (arXiv:2104.01604, Table 5): spoken language understanding benchmark for numeric
// commands, reporting test-real intent-and-slot accuracy (%) across five baseline architectures and
// three training sets, with SLU WER and test-synth scores in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2104.01604';
const leadNum = (s: string | undefined) => num((s ?? '').split(/\\pm|±|_/)[0]);

const board: Leaderboard = {
  benchmark: 'timers-and-such',
  static: 'paper',
  url: 'https://arxiv.org/abs/2104.01604',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Test-real semantic accuracy (%) averaged over 5 seeds from Table 5, with test-real SLU WER and test-synth results in stats.',
  stats: {
    testRealSluWer: { name: 'Test-real SLU WER', unit: '%', better: 'lower' },
    testSynthAcc: { name: 'Test-synth accuracy', unit: '%', better: 'higher' },
    testSynthSluWer: { name: 'Test-synth SLU WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = flatPaperTables(html)
      .map(grid)
      .find((t) => t.length >= 15 && t[0]?.length === 6 && /test-real/i.test(t[0]?.join(' ') ?? '') && /test-synth/i.test(t[0]?.join(' ') ?? ''));
    if (!tbl) throw new Error('Timers and Such Table 5 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '').trim();
      const rawTrain = (r[1] ?? '').trim();
      const realAcc = leadNum(r[2]);
      if (!model || !rawTrain || realAcc === undefined) continue;
      const setting = rawTrain === '(both)' ? 'train-real + train-synth' : rawTrain;
      const metrics: Record<string, number> = {};
      const rWer = leadNum(r[3]); if (rWer !== undefined) metrics.testRealSluWer = rWer;
      const sAcc = leadNum(r[4]); if (sAcc !== undefined) metrics.testSynthAcc = sAcc;
      const sWer = leadNum(r[5]); if (sWer !== undefined) metrics.testSynthSluWer = sWer;
      rows.push({ model, setting, score: realAcc, metrics });
    }
    return checked(rows, 15);
  },
};

export default board;
