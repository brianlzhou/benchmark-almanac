import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const DOMAINS = [
  ['protein', 'Protein Biochemistry'],
  ['cell', 'Cell Culture'],
  ['molecular', 'Molecular Biology'],
  ['staining', 'Staining'],
  ['genomics', 'Genomics'],
  ['microbiology', 'Microbiology'],
  ['media', 'Media'],
  ['organism', 'Organism'],
  ['chemical', 'Chemical'],
] as const;

const board: Leaderboard = {
  benchmark: 'benchbench-protocol',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.23898',
  feed: 'https://arxiv.org/html/2608.23898',
  terms: 'Tables E1 and E2 from the BenchBench-Protocol paper (arXiv:2608.23898, CC BY 4.0).',
  headline: 'Single-attempt expected normalized rubric score (@1) across 149 real-world wet-lab protocol modification tasks, scaled to percentages.',
  parts: Object.fromEntries(DOMAINS),
  stats: {
    bestOf2: { name: 'Expected Best-of-2', unit: '%', better: 'higher' },
    bestOf5: { name: 'Expected Best-of-5', unit: '%', better: 'higher' },
    bestOf10: { name: 'Expected Best-of-10', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.23898');
    const tables = parseLtxTables(html);
    const te2 = tables.find((t) => /Table\s+E2\b/i.test(t.caption) && /best-of-/i.test(t.caption));
    if (!te2) throw new Error('BenchBench-Protocol Table E2 not found');
    const te1 = tables.find((t) => /Table\s+E1\b/i.test(t.caption) && /source-protocol domain/i.test(t.caption));
    const domByModel = new Map<string, Record<string, number>>();
    if (te1) {
      for (const r of te1.rows) {
        const name = r[0]?.trim() ?? '';
        if (!name || /^Model$/i.test(name)) continue;
        const m: Record<string, number> = {};
        DOMAINS.forEach(([k], i) => {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) m[k] = round(v * 100, 1);
        });
        domByModel.set(name, m);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of te2.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^System$/i.test(name) || isRefRow(name)) continue;
      const at1 = firstNum(r[1]);
      if (at1 === undefined) continue;
      const at2 = firstNum(r[2]);
      const at5 = firstNum(r[3]);
      const at10 = firstNum(r[4]);
      // E2's interval is for best-of-10 only. Never attach it to the @1 headline.
      const bounds = /^\[(\.\d+),\s*(\.\d+)\]$/.exec(r[6]);
      if (te2.rows[0]?.[6] !== '95% CI @10' || !bounds || at10 === undefined ||
          !(Number(bounds[1]) <= at10 && at10 <= Number(bounds[2]))) throw new Error('Invalid @10 interval');
      rows.push({
        model: guardSnapshot(name),
        score: round(at1 * 100, 1),
        metrics: {
          bestOf10Low: round(Number(bounds[1]) * 100, 1),
          bestOf10High: round(Number(bounds[2]) * 100, 1),
          ...(at2 !== undefined ? { bestOf2: round(at2 * 100, 1) } : {}),
          ...(at5 !== undefined ? { bestOf5: round(at5 * 100, 1) } : {}),
          ...(at10 !== undefined ? { bestOf10: round(at10 * 100, 1) } : {}),
          ...(domByModel.get(name) ?? {}),
        },
      });
    }
    return rows;
  },
};

export default board;
