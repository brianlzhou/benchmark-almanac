import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://ukplab.github.io/scicoqa';

export default {
  benchmark: 'scicoqa',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official UKP Lab SciCoQA project website (ukplab.github.io/scicoqa).',
  headline: 'Paper-code discrepancy detection F1 (%) on SciCoQA from the official project website, with Precision and Recall in stats.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-OSS 20B': 'gpt-oss-20b',
  },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => t.some((r) => /^F1$/i.test(r[0] ?? '')) && t.some((r) => /^Precision$/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('scicoqa: evaluation table not found');
    const models = tbl[0].slice(1).map((s) => s.trim()).filter(Boolean);
    const precRow = tbl.find((r) => /^Precision$/i.test(r[0] ?? ''));
    const recRow = tbl.find((r) => /^Recall$/i.test(r[0] ?? ''));
    const f1Row = tbl.find((r) => /^F1$/i.test(r[0] ?? ''));
    if (!f1Row) throw new Error('scicoqa: F1 row not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const f1 = num(f1Row[i + 1]);
      if (f1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const p = num(precRow?.[i + 1]); if (p !== undefined) metrics.precision = p;
      const r = num(recRow?.[i + 1]); if (r !== undefined) metrics.recall = r;
      rows.push({ model: guardUndated(models[i]), score: f1, metrics });
    }
    if (rows.length < 3) throw new Error(`scicoqa: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
