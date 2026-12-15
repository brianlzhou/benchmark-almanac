import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

// Exact identifiers from Table 3: Qwen3-VL-8B-Instruct, InternVL3.5-8B-Instruct
const CHECKPOINTS: Record<string, string> = {
  'Qwen3-VL-8B': 'Qwen3-VL-8B-Instruct',
  'InternVL3.5-8B': 'InternVL3.5-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'cocobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.28266',
  feed: 'https://arxiv.org/html/2608.28266',
  terms: 'Tables 1 and 3 from the CoCoBench paper (arXiv:2608.28266, CC BY 4.0).',
  headline: 'Overall multi-agent task success rate across all 897 CoCoBench household coordination episodes under centralized image observation.',
  parts: {
    d1: 'D1 Task Allocation',
    d2: 'D2 Sequential Ordering',
    d3: 'D3 Mutual Exclusion',
    d4: 'D4 Handoff Coordination',
  },
  stats: {
    constructScore: { name: 'Overall Construct Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.28266');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Main results on CoCoBench/i.test(t.caption));
    if (!tbl) throw new Error('CoCoBench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /^(?:Proprietary|Open-weight)/i.test(raw) || isRefRow(raw)) continue;
      const sr = firstNum(r[1]);
      if (sr === undefined) continue;
      const cs = firstNum(r[2]);
      const d1 = firstNum(r[3]);
      const d2 = firstNum(r[5]);
      const d3 = firstNum(r[7]);
      const d4 = firstNum(r[9]);
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: sr,
        metrics: {
          ...(cs !== undefined ? { constructScore: cs } : {}),
          ...(d1 !== undefined ? { d1 } : {}),
          ...(d2 !== undefined ? { d2 } : {}),
          ...(d3 !== undefined ? { d3 } : {}),
          ...(d4 !== undefined ? { d4 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
