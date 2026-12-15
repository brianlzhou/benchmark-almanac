import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://sibench.github.io/Awesome-Visual-Spatial-Reasoning/';

export default {
  benchmark: 'sibench-vsr',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the SIBench project page (arXiv:2509.18905).',
  headline: 'SIBench overall visual spatial reasoning accuracy (%) across basic perception, spatial understanding, and planning from the project page (reported proportions scaled to percent).',
  parts: {
    perception: 'Basic perception',
    understanding: 'Spatial understanding',
    planning: 'Planning',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find(
      (g) => /basic perception/i.test((g[0] ?? []).join(' ')) && /planning/i.test((g[0] ?? []).join(' ')) && g.length >= 10,
    );
    if (!t) throw new Error('sibench-vsr: main SIBench table not found');
    const ovIdx = t[0].findIndex((h) => /^overall/i.test(cleanCell(h)));
    const pIdx = t[0].findIndex((h) => /basic perception/i.test(cleanCell(h)));
    const uIdx = t[0].findIndex((h) => /spatial understanding/i.test(cleanCell(h)));
    const plIdx = t[0].findIndex((h) => /^planning/i.test(cleanCell(h)));
    if (ovIdx < 0) throw new Error('sibench-vsr: Overall column not found');

    const toPct = (x: number) => round(x <= 1 ? x * 100 : x, 2);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[ovIdx]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const p = pIdx >= 0 ? firstNum(r[pIdx]) : undefined;
      const u = uIdx >= 0 ? firstNum(r[uIdx]) : undefined;
      const pl = plIdx >= 0 ? firstNum(r[plIdx]) : undefined;
      if (p !== undefined) metrics.perception = toPct(p);
      if (u !== undefined) metrics.understanding = toPct(u);
      if (pl !== undefined) metrics.planning = toPct(pl);
      rows.push({
        model: guardSnapshot(name),
        score: toPct(ov),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`sibench-vsr: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
