import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseBracketCi(cell: string | undefined): { low?: number; high?: number } {
  if (!cell) return {};
  const m = cell.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  if (!m) return {};
  return { low: Number(m[1]), high: Number(m[2]) };
}

const board: Leaderboard = {
  benchmark: 'vericontest',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08553',
  feed: 'https://arxiv.org/html/2605.08553',
  terms: 'Tables 7 and 9 from the VeriContest paper (arXiv:2605.08553, CC BY 4.0).',
  headline: 'End-to-end verifiable Rust specification, implementation, and Verus proof Pass@1 across 1,006 VeriContest problems with 95% bootstrap confidence intervals.',
  parts: {
    nl2spec: 'SpecGen (nl2spec)',
    nl2code: 'CodeGen (nl2code)',
    spec2code: 'CodeGen (spec2code)',
    nlSpec2code: 'CodeGen (nl_spec2code)',
    specCode2proof: 'ProofGen (spec_code2proof)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08553');
    const tables = parseLtxTables(html);
    const t7 = tables.find((t) => /Table\s+7\b/i.test(t.caption) && /Detailed Configurations/i.test(t.caption));
    const t9 = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /95% problem-bootstrap/i.test(t.caption));
    if (!t9) throw new Error('VeriContest Table 9 not found');

    const checkpoints = new Map<string, string>();
    if (t7) {
      for (const r of t7.rows.slice(1)) {
        const name = r[1]?.trim() ?? '';
        const ckpt = r[2]?.trim() ?? '';
        if (name && ckpt) checkpoints.set(name.toLowerCase(), ckpt);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t9.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const nl2spec = firstNum(r[1]);
      const nl2code = firstNum(r[2]);
      const spec2code = firstNum(r[3]);
      const nlSpec2code = firstNum(r[4]);
      const specCode2proof = firstNum(r[5]);
      const end2end = firstNum(r[6]);
      if (end2end === undefined) continue;
      const ci = parseBracketCi(r[6]);
      const ckpt = checkpoints.get(name.toLowerCase()) ?? name;
      rows.push({
        model: guardSnapshot(ckpt),
        score: end2end,
        ...(ci.low !== undefined && ci.high !== undefined ? { low: ci.low, high: ci.high } : {}),
        metrics: {
          ...(nl2spec !== undefined ? { nl2spec } : {}),
          ...(nl2code !== undefined ? { nl2code } : {}),
          ...(spec2code !== undefined ? { spec2code } : {}),
          ...(nlSpec2code !== undefined ? { nlSpec2code } : {}),
          ...(specCode2proof !== undefined ? { specCode2proof } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
