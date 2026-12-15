import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const DOMAINS: Record<string, [string, string]> = {
  art: ['art', 'Art'],
  commercial: ['commercial', 'Commercial Studies'],
  culture: ['culture', 'Culture'],
  geography: ['geography', 'Geography'],
  history: ['history', 'History'],
  law: ['law', 'Law'],
  'political science': ['politicalScience', 'Political Science'],
  science: ['science', 'Science'],
  sports: ['sports', 'Sports'],
};

const board: Leaderboard = {
  benchmark: 'l3cube-indicquest-v2',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.15535',
  feed: 'https://arxiv.org/html/2608.15535',
  terms: 'Tables 4 and 5 from the L3Cube-IndicQuest v2 paper (arXiv:2608.15535, CC BY 4.0).',
  headline: 'LLM-as-a-judge accuracy on the 3,471-question English subset of L3Cube-IndicQuest v2 across nine curriculum domains.',
  parts: Object.fromEntries(Object.values(DOMAINS)),
  stats: {
    exactSubstring: { name: 'Exact Substring Matching', unit: '%', better: 'higher' },
    wordOverlap: { name: 'Word Overlap Matching', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.15535');
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Domain-wise model accuracy/i.test(t.caption));
    const t5 = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /three evaluation protocols/i.test(t.caption));
    if (!t5) throw new Error('L3Cube-IndicQuest v2 Table 5 not found');
    const domainByModel = new Map<string, Record<string, number>>();
    if (t4 && t4.rows.length > 2) {
      const hdr = t4.rows[0];
      for (let ci = 1; ci < hdr.length; ci++) {
        const mName = hdr[ci]?.trim() ?? '';
        if (!mName) continue;
        const m: Record<string, number> = {};
        for (const r of t4.rows.slice(1)) {
          const domRaw = (r[0] ?? '').replace(/\s*\(\d+\)\s*$/, '').trim().toLowerCase();
          const def = DOMAINS[domRaw];
          if (!def) continue;
          const v = firstNum(r[ci]);
          if (v !== undefined) m[def[0]] = v;
        }
        domainByModel.set(mName, m);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const judge = firstNum(r[1]);
      if (judge === undefined) continue;
      const exactSub = firstNum(r[2]);
      const wordOv = firstNum(r[3]);
      rows.push({
        model: guardSnapshot(raw),
        score: judge,
        metrics: {
          ...(exactSub !== undefined ? { exactSubstring: exactSub } : {}),
          ...(wordOv !== undefined ? { wordOverlap: wordOv } : {}),
          ...(domainByModel.get(raw) ?? {}),
        },
      });
    }
    return rows;
  },
};

export default board;
