import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string): string {
  if (/^Opus 4\.7$/i.test(raw)) return 'Claude Opus 4.7';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'atrbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1505/',
  feed: 'https://aclanthology.org/2026.emnlp-main.1505.pdf',
  terms: 'Table 3 from the ATRBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Task Success Accuracy under the Ask-to-Remember (ATR) protocol across 20 personas.',
  stats: {
    tsAccDefault: { name: 'Default TSAcc', unit: '%' },
    tsAccAlwaysAsk: { name: 'Always-Ask TSAcc', unit: '%' },
    tsAccOracle: { name: 'Oracle TSAcc', unit: '%' },
    ruleCovAtr: { name: 'ATR Rule Coverage', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const rawSec = sliceBetween(text, /TSAcc \(%\) ↑\s+Ask ↓/, /Table 3:\s*Main ATRBench scorecard/, 6000);
    const sec = rawSec.replace(/†/g, '');
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 14 });
    return parsed.map((r) => ({
      model: normalizeModel(r.label),
      score: r.nums[1],
      metrics: {
        tsAccDefault: r.nums[0],
        tsAccAlwaysAsk: r.nums[2],
        tsAccOracle: r.nums[3],
        ruleCovAtr: r.nums[6],
      },
    }));
  },
};

export default board;
