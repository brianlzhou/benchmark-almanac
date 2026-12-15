import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const DOMAINS = [
  ['med', 'Medical'],
  ['finance', 'Finance'],
  ['legal', 'Legal'],
  ['business', 'Business'],
  ['stem', 'STEM'],
  ['education', 'Education'],
] as const;

const board: Leaderboard = {
  benchmark: 'startupbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.17800',
  feed: 'https://arxiv.org/html/2608.17800',
  terms: 'Tables 3 and 5 from the StartupBench paper (arXiv:2608.17800, CC BY 4.0).',
  headline: 'Importance-weighted mean per-task rubric score averaged over three independent runs across 97 end-to-end startup workflow tasks.',
  parts: Object.fromEntries(DOMAINS),
  stats: {
    successRate: { name: 'Success Rate (>= 90)', unit: '%', better: 'higher' },
    formatCompliance: { name: 'Output-Format Compliance', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.17800');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Model performance of StartupBench/i.test(t.caption));
    if (!t3) throw new Error('StartupBench Table 3 not found');
    const t5 = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /Output-format compliance/i.test(t.caption));
    const compMap = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows) {
        const name = r[0]?.trim() ?? '';
        const v = firstNum(r[1]);
        if (name && v !== undefined && !/^Model$/i.test(name)) compMap.set(name, v);
      }
    }
    let section: 'avg' | 'sr' | '' = '';
    const avgRows: { name: string; overall: number; parts: Record<string, number> }[] = [];
    const srMap = new Map<string, number>();
    for (const r of t3.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name)) continue;
      if (/^Average score/i.test(name)) { section = 'avg'; continue; }
      if (/^Success rate/i.test(name)) { section = 'sr'; continue; }
      if (isRefRow(name)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      if (section === 'avg') {
        const parts: Record<string, number> = {};
        DOMAINS.forEach(([k], i) => {
          const v = firstNum(r[i + 2]);
          if (v !== undefined) parts[k] = v;
        });
        avgRows.push({ name, overall, parts });
      } else if (section === 'sr') {
        srMap.set(name, overall);
      }
    }
    return avgRows.map((x) => {
      const sr = srMap.get(x.name);
      const comp = compMap.get(x.name);
      return {
        model: guardSnapshot(x.name),
        score: x.overall,
        trials: 3,
        metrics: {
          ...x.parts,
          ...(sr !== undefined ? { successRate: sr } : {}),
          ...(comp !== undefined ? { formatCompliance: comp } : {}),
        },
      };
    });
  },
};

export default board;
