import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.15570';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function parseBlockMeans(rows: string[][]): Map<string, { low?: number; high?: number; multi?: number }> {
  const byModel = new Map<string, { low?: number; high?: number; multi?: number }>();
  let block: 'low' | 'high' | 'multi' | null = null;
  for (const r of rows) {
    const c0 = r[0]?.trim() ?? '';
    if (/^Low-level Editing$/i.test(c0)) { block = 'low'; continue; }
    if (/^High-level Editing$/i.test(c0)) { block = 'high'; continue; }
    if (/^Multi-round Editing$/i.test(c0)) { block = 'multi'; continue; }
    if (!block || !c0 || /^Model$/i.test(c0) || /^Exp\s*(?:Min|Max)$/i.test(c0) || isRefRow(c0)) continue;
    const nums = r.slice(1).map((c) => firstNum(c)).filter((v): v is number => v !== undefined);
    const expected = block === 'multi' ? 7 : 8;
    if (nums.length < expected) continue;
    const mean = nums.slice(0, expected).reduce((a, b) => a + b, 0) / expected;
    const entry = byModel.get(c0) ?? {};
    entry[block] = round(mean);
    byModel.set(c0, entry);
  }
  return byModel;
}

const board: Leaderboard = {
  benchmark: 'i2ebench-2-0',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean across Low-level Editing (8 dimensions), High-level Editing (8 dimensions), and Multi-round Editing (7 dimensions) using original instructions and the GPT judge from Table 1 of arXiv:2606.15570. Diverse-instruction mean (Table 2) and across-judge average rank (Table 8) are in stats.',
  headline: 'Mean editing score across low-level, high-level, and multi-round tasks (Table 1)',
  parts: {
    lowLevel: { name: 'Low-level Editing', unit: '%', better: 'higher', note: 'Mean of 8 low-level editing dimensions under original instructions (Table 1)' },
    highLevel: { name: 'High-level Editing', unit: '%', better: 'higher', note: 'Mean of 8 high-level editing dimensions under original instructions (Table 1)' },
    multiRound: { name: 'Multi-round Editing', unit: '%', better: 'higher', note: 'Mean of 7 multi-round editing dimensions under original instructions (Table 1)' },
  },
  stats: {
    diverseAvg: { name: 'Diverse instructions', unit: '%', better: 'higher', note: 'Mean of low-level, high-level, and multi-round scores under diverse instructions (Table 2)' },
    avgRank: { name: 'Across-judge Avg Rank', unit: 'score', better: 'lower', note: 'Average rank across GPT, Qwen3VL-8B, and LLaVA-1.5-7B judges (Table 8)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /original instructions/i.test(t.caption) && !/Qwen3VL|LLaVA/i.test(t.caption));
    if (!t1) throw new Error('i2ebench-2-0: Table 1 not found');
    const orig = parseBlockMeans(t1.rows);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /diverse instructions/i.test(t.caption) && !/Qwen3VL|LLaVA/i.test(t.caption));
    const div = t2 ? parseBlockMeans(t2.rows) : new Map();

    const t8 = tables.find((t) => /Table\s*8\b/i.test(t.caption) && /Average rank/i.test(t.caption));
    const rankMap = new Map<string, number>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const rk = firstNum(r[5]);
        if (name && rk !== undefined) rankMap.set(name.toLowerCase(), round(rk));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, b] of orig.entries()) {
      if (b.low === undefined || b.high === undefined || b.multi === undefined) continue;
      const score = round((b.low + b.high + b.multi) / 3);
      const metrics: Record<string, number> = {
        lowLevel: b.low,
        highLevel: b.high,
        multiRound: b.multi,
      };
      const d = div.get(raw);
      if (d && d.low !== undefined && d.high !== undefined && d.multi !== undefined) {
        metrics.diverseAvg = round((d.low + d.high + d.multi) / 3);
      }
      const rk = rankMap.get(raw.toLowerCase());
      if (rk !== undefined) metrics.avgRank = rk;

      const model = /^Qwen-image$/i.test(raw) ? 'Qwen-Image' : raw;
      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
