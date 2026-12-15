import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Gemini 3 Flash-H': 'Gemini 3 Flash',
  'GLM5.3 Flash': 'GLM-5.3-Flash',
};

const board: Leaderboard = {
  benchmark: 'async-rbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.32429',
  feed: 'https://arxiv.org/html/2610.32429',
  terms: 'Tables 3 and 4 from the Async-RBench paper (arXiv:2610.32429, CC BY 4.0).',
  headline: 'Dynamic Resilience Score (DRS, 0 to 100) across eight asynchronous tool-execution scenarios.',
  stats: {
    asyncSuccess: { name: 'Async Task Success', unit: '%' },
    batchedSuccess: { name: 'Batched Task Success', unit: '%' },
    calls: { name: 'Mean Tool Calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.32429');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /DRS/i.test(t.caption));
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Task success/i.test(t.caption));
    if (!t3) throw new Error('Async-RBench Table 3 not found');
    const t4Map = new Map<string, { batched?: number; async?: number }>();
    if (t4) {
      for (const r of t4.rows) {
        const k = r[0]?.trim() ?? '';
        if (!k || /^Agent$/i.test(k) || isRefRow(k)) continue;
        t4Map.set(k, { batched: firstNum(r[1]), async: firstNum(r[2]) });
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Agent$/i.test(raw) || isRefRow(raw)) continue;
      const calls = firstNum(r[9]);
      const drs = firstNum(r[10]);
      if (drs === undefined) continue;
      const extra = t4Map.get(raw);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        ...(raw === 'Gemini 3 Flash-H' ? { setting: 'High reasoning' } : {}),
        score: drs,
        metrics: {
          ...(extra?.async !== undefined ? { asyncSuccess: extra.async } : {}),
          ...(extra?.batched !== undefined ? { batchedSuccess: extra.batched } : {}),
          ...(calls !== undefined ? { calls } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
