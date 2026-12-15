import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '').trim();
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'm3-vqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25122',
  feed: 'https://arxiv.org/html/2604.25122',
  terms: 'Table 3 from the M3-VQA paper (arXiv:2604.25122, CC BY 4.0).',
  headline: 'Overall zero-evidence multimodal VQA accuracy (Original setting) across 13,125 multi-entity, multi-hop questions.',
  parts: {
    hop1: '1-Hop',
    hop2: '2-Hop',
    hop3: '3-Hop',
    hop4Plus: '4+ Hops',
    ent1: '1 Entity',
    ent2: '2 Entities',
    ent3: '3 Entities',
    ent4Plus: '4+ Entities',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25122');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Original setting/i.test(t.caption));
    if (!tbl) throw new Error('M3-VQA Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      // Stop before the text-only caption-cascaded section ("Question and Image Description as Input")
      if (/Question and Image Description/i.test(raw) || /\(\s*text\s*\)/i.test(raw)) break;
      const hop1 = firstNum(r[1]);
      const hop2 = firstNum(r[2]);
      const hop3 = firstNum(r[3]);
      const hop4Plus = firstNum(r[4]);
      const ent1 = firstNum(r[5]);
      const ent2 = firstNum(r[6]);
      const ent3 = firstNum(r[7]);
      const ent4Plus = firstNum(r[8]);
      const all = firstNum(r[9]);
      if (all === undefined) continue;
      rows.push({
        model: normalizeModel(raw),
        score: all,
        metrics: {
          ...(hop1 !== undefined ? { hop1 } : {}),
          ...(hop2 !== undefined ? { hop2 } : {}),
          ...(hop3 !== undefined ? { hop3 } : {}),
          ...(hop4Plus !== undefined ? { hop4Plus } : {}),
          ...(ent1 !== undefined ? { ent1 } : {}),
          ...(ent2 !== undefined ? { ent2 } : {}),
          ...(ent3 !== undefined ? { ent3 } : {}),
          ...(ent4Plus !== undefined ? { ent4Plus } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
