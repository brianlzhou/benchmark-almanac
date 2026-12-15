// Mistral Audio Understanding Benchmark (AU Bench): Table 8 of the Voxtral technical report (arXiv:2507.13264).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperTables, leadingNumber } from '../lib/boards/vendor-paper.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const HTML = 'https://arxiv.org/html/2507.13264v1';

const board: Leaderboard = {
  benchmark: 'audio-understanding-benchmark-mistral',
  static: 'paper',
  url: 'https://mistral.ai/news/voxtral/',
  feed: `${HTML} (Table 8, AU Bench column)`,
  terms: 'Public Voxtral arXiv technical report. Benchmark Almanac credits Mistral AI and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const all = await paperTables(HTML);
    const t = all.find((tbl) => tbl[0]?.includes('AU Bench'));
    if (!t) throw new Error('Voxtral AU Bench table missing');
    const col = t[0].indexOf('AU Bench');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const raw = r[col];
      if (!model || !raw) continue;
      rows.push({ model: guardSnapshot(model), score: leadingNumber(raw) });
    }
    if (!rows.length) throw new Error('Voxtral AU Bench rows missing');
    return rows;
  },
};

export default board;
