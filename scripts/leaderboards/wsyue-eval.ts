// WSYue-eval evaluates Cantonese automatic speech recognition on short and long conversational test sets (WSYue-ASR-eval).
// Table 3 of the benchmark-introducing WenetSpeech-Yue paper publishes Short and Long MER (%) (lower is better) for 14 ASR models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.03959';

const cleanModel = (raw: string) =>
  raw
    .replace(/\s+[A-Z][\w.-]+(?:\s+et\s+al\.)\s*\[\d{4}[a-z]?\]\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

const board: Leaderboard = {
  benchmark: 'wsyue-eval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2509.03959',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2509.03959 with robots.txt allowing HTML access.',
  headline: 'Mean Mixed Error Rate (MER %, lower is better) across WSYue-ASR-eval Short and Long splits (Table 3)',
  parts: {
    short_mer: 'Short MER',
    long_mer: 'Long MER',
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.includes('WSYue-ASR-eval') && tbl[1]?.includes('Short') && tbl[1]?.includes('Long'),
    );
    if (!t) throw new Error('WenetSpeech-Yue Table 3 not found');

    const shortCol = t[0].findIndex((h, c) => h === 'WSYue-ASR-eval' && t[1][c] === 'Short');
    const longCol = t[0].findIndex((h, c) => h === 'WSYue-ASR-eval' && t[1][c] === 'Long');
    if (shortCol < 0 || longCol < 0) throw new Error('WSYue-ASR-eval Short/Long columns not found');

    if (t[0][1] !== '#Params' || t[1][1] !== '(M)') throw new Error('WSYue-ASR: check size unit');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const sMer = num(r[shortCol]);
      const lMer = num(r[longCol]);
      if (!raw || sMer === undefined || lMer === undefined) continue;
      const score = Math.round(((sMer + lMer) / 2) * 100) / 100;
      if (!/^\d+$/.test(r[1])) throw new Error('WSYue-ASR: missing size for ' + raw);
      rows.push({
        model: cleanModel(raw),
        params: Number(r[1]) / 1000,
        score,
        metrics: { short_mer: sMer, long_mer: lMer },
      });
    }
    return checked(rows);
  },
};

export default board;
