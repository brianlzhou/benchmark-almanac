import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/video-db/ocr-benchmark';
const FEED = 'https://raw.githubusercontent.com/video-db/ocr-benchmark/main/README.md';

export default {
  benchmark: 'videodb-video-ocr-benchmark',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the VideoDB OCR benchmark repository README (arXiv:2502.06445).',
  headline: 'VideoDB Video OCR Benchmark average character accuracy (%) across 1,477 video frames from the repository README.',
  stats: {
    cer: { name: 'Character error rate (CER)', unit: '%', better: 'lower' },
    wer: { name: 'Word error rate (WER)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /character error rate/i.test((g[0] ?? []).join(' ')) && /average accuracy/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('videodb-video-ocr-benchmark: results table not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const acc = firstNum(r[3]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const cer = firstNum(r[1]); if (cer !== undefined) metrics.cer = toPct(cer);
      const wer = firstNum(r[2]); if (wer !== undefined) metrics.wer = toPct(wer);
      rows.push({
        model: guardSnapshot(name),
        score: round(acc, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`videodb-video-ocr-benchmark: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
