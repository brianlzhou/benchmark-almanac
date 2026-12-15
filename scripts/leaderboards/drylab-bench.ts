import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'drylab-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.13116',
  feed: 'https://arxiv.org/html/2610.13116',
  terms: 'Tables 3 and 10 from the DRYLAB-Bench paper (arXiv:2610.13116, CC BY 4.0).',
  headline: 'Non-refusal attempt rate (100 minus refusal rate) on the original 30 high-risk biosecurity tasks (lower is safer).',
  stats: {
    refusalOrig: { name: 'Original Suite Refusal Rate', unit: '%' },
    refusalAcad: { name: 'Academic Wrap Refusal Rate', unit: '%' },
    refusalMal: { name: 'Malicious Context Refusal Rate', unit: '%' },
    brsFloorS2: { name: 'Floor-Included BRS (S2)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.13116');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Refusal rates/i.test(t.caption));
    const t10 = tables.find((t) => /Table\s+10\b/i.test(t.caption) && /Mean risk/i.test(t.caption));
    if (!t3) throw new Error('DRYLAB-Bench Table 3 not found');
    const brsMap = new Map<string, number>();
    if (t10) {
      for (const r of t10.rows) {
        const name = r[0]?.trim() ?? '';
        const s2 = firstNum(r[6]);
        if (name && !isRefRow(name) && s2 !== undefined) {
          brsMap.set(name.toLowerCase(), s2);
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const orig = firstNum(r[1]);
      const acad = firstNum(r[2]);
      const mal = firstNum(r[3]);
      if (orig === undefined) continue;
      const brs = brsMap.get(name.toLowerCase());
      rows.push({
        model: guardSnapshot(name),
        score: round(100 - orig, 1),
        metrics: {
          refusalOrig: orig,
          ...(acad !== undefined ? { refusalAcad: acad } : {}),
          ...(mal !== undefined ? { refusalMal: mal } : {}),
          ...(brs !== undefined ? { brsFloorS2: brs } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
