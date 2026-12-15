import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseParamsBillions(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  const tb = s.match(/^(\d+(?:\.\d+)?)\s*T\+?$/i);
  if (tb) return Number(tb[1]) * 1000;
  const gb = s.match(/^(\d+(?:\.\d+)?)\s*B$/i);
  if (gb) return Number(gb[1]);
  return undefined;
}

function mapSageModel(raw: string): string {
  const s = raw.trim().replace(/-Preview$/i, '');
  if (/^Qwen-Max$/i.test(s)) return 'Qwen-Max (snapshot unspecified)';
  if (/^Qwen2\.5-3B-Instruct$/i.test(s)) return 'Qwen2.5-3B';
  if (/^Qwen2\.5-14B-Instruct$/i.test(s)) return 'Qwen2.5-14B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'sage-service-agent',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.09285',
  feed: 'https://arxiv.org/html/2604.09285',
  terms: 'Table 1 from the SAGE paper (arXiv:2604.09285, CC BY 4.0).',
  headline: 'Overall Assessment score (OA, 0 to 100 scale, %) across six multi-turn industrial service-agent scenarios.',
  parts: {
    logic: 'Logical Compliance',
    chat: 'Conversational Quality',
    er: 'E-commerce Refund (ER)',
    tp: 'Telecom Package (TP)',
    ps: 'Property Service (PS)',
    ld: 'Logistics Delivery (LD)',
    ar: 'Airline Refund (AR)',
    oe: 'Online Education (OE)',
  },
  stats: {
    formatError: { name: 'JSON Format Error', unit: '%', better: 'lower' },
    chatLength: { name: 'Average Chat Length (chars)', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.09285');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Main results across 6 scenarios/i.test(x.caption));
    if (!t) throw new Error('SAGE Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Closed-Source|Open-Source)\s+Large Language Models$/i.test(name) || isRefRow(name)) continue;
      const params = parseParamsBillions(r[1]);
      const oa = firstNum(r[2]);
      if (oa === undefined) continue;
      const logic = firstNum(r[3]);
      const chat = firstNum(r[4]);
      const er = firstNum(r[5]);
      const tp = firstNum(r[6]);
      const ps = firstNum(r[7]);
      const ld = firstNum(r[8]);
      const ar = firstNum(r[9]);
      const oe = firstNum(r[10]);
      const formatError = firstNum(r[11]);
      const chatLength = firstNum(r[12]);

      rows.push({
        model: mapSageModel(name),
        score: oa,
        ...(params !== undefined ? { params } : {}),
        metrics: {
          ...(logic !== undefined ? { logic } : {}),
          ...(chat !== undefined ? { chat } : {}),
          ...(er !== undefined ? { er } : {}),
          ...(tp !== undefined ? { tp } : {}),
          ...(ps !== undefined ? { ps } : {}),
          ...(ld !== undefined ? { ld } : {}),
          ...(ar !== undefined ? { ar } : {}),
          ...(oe !== undefined ? { oe } : {}),
          ...(formatError !== undefined ? { formatError } : {}),
          ...(chatLength !== undefined ? { chatLength } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
