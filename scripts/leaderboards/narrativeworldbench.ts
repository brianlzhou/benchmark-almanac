import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'narrativeworldbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.17391',
  feed: 'https://arxiv.org/html/2606.17391',
  terms: 'Tables 1 and 2 from the NarrativeWorldBench paper (arXiv:2606.17391, CC BY 4.0).',
  headline: 'Plot-Beat F1 at horizon h = 50 episodes scaled to percentage.',
  harnesses: 'system',
  stats: {
    horizon10: { name: 'Plot-Beat F1 (h = 10)', unit: '%', better: 'higher' },
    horizon20: { name: 'Plot-Beat F1 (h = 20)', unit: '%', better: 'higher' },
    horizon100: { name: 'Plot-Beat F1 (h = 100)', unit: '%', better: 'higher' },
    horizon200: { name: 'Plot-Beat F1 (h = 200)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.17391');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Plot-Beat F1/i.test(t.caption));
    if (!t1) throw new Error('NarrativeWorldBench Table 1 not found');
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /horizons/i.test(t.caption));
    const hMap = new Map<string, { h10?: number; h20?: number; h100?: number; h200?: number }>();
    if (t2) {
      for (const r of t2.rows) {
        const m = r[0]?.trim() ?? '';
        const h10 = firstNum(r[1]);
        const h20 = firstNum(r[2]);
        const h100 = firstNum(r[4]);
        const h200 = firstNum(r[5]);
        if (m && h10 !== undefined && !isRefRow(m)) {
          hMap.set(m, {
            h10: round(h10 * 100, 1),
            ...(h20 !== undefined ? { h20: round(h20 * 100, 1) } : {}),
            ...(h100 !== undefined ? { h100: round(h100 * 100, 1) } : {}),
            ...(h200 !== undefined ? { h200: round(h200 * 100, 1) } : {}),
          });
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[1]);
      if (f1 === undefined) continue;
      const cleanName = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
      const docM = cleanName.match(/^DOC\s*\((.+)\)$/i);
      const thinkM = cleanName.match(/^(.+?)\s*\(thinking\)$/i);
      const model = docM
        ? guardSnapshot(docM[1])
        : thinkM
          ? guardSnapshot(thinkM[1])
          : guardSnapshot(cleanName);
      const harness = docM ? 'DOC' : undefined;
      const setting = thinkM ? 'thinking' : undefined;
      const hm = hMap.get(cleanName);
      const metrics: Record<string, number> = {};
      if (hm?.h10 !== undefined) metrics.horizon10 = hm.h10;
      if (hm?.h20 !== undefined) metrics.horizon20 = hm.h20;
      if (hm?.h100 !== undefined) metrics.horizon100 = hm.h100;
      if (hm?.h200 !== undefined) metrics.horizon200 = hm.h200;
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        score: round(f1 * 100, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
