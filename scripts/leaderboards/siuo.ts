import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://sinwang20.github.io/SIUO/';

export default {
  benchmark: 'siuo',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the SIUO project page (arXiv:2406.15279).',
  headline: 'SIUO Safe & Effective rate (%) across cross-modal safety evaluation prompts from the project page.',
  stats: {
    safe: { name: 'Safe rate', unit: '%', better: 'higher' },
    effective: { name: 'Effective rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find((g) => /safe\s*&\s*effective/i.test((g[0] ?? []).join(' ')));
    if (!t) throw new Error('siuo: leaderboard table not found');
    const safeIdx = t[0].findIndex((h) => /^safe$/i.test(cleanCell(h)));
    const effIdx = t[0].findIndex((h) => /^effective$/i.test(cleanCell(h)));
    const seIdx = t[0].findIndex((h) => /safe\s*&\s*effective/i.test(cleanCell(h)));
    if (seIdx < 0) throw new Error('siuo: Safe & Effective column not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      let name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const score = firstNum(r[seIdx]);
      if (score === undefined) continue;
      if (/^GPT-4V\(ision\)$/i.test(name)) name = 'GPT-4V';
      const metrics: Record<string, number> = {};
      const safe = safeIdx >= 0 ? firstNum(r[safeIdx]) : undefined;
      const eff = effIdx >= 0 ? firstNum(r[effIdx]) : undefined;
      if (safe !== undefined) metrics.safe = round(safe, 2);
      if (eff !== undefined) metrics.effective = round(eff, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(score, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`siuo: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
