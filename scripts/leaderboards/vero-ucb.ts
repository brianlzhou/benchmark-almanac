import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const TOTAL_INSTANCES = 43;

const board: Leaderboard = {
  benchmark: 'vero-ucb',
  static: 'paper',
  harnesses: 'system',
  url: 'https://arxiv.org/abs/2608.13522',
  feed: 'https://arxiv.org/html/2608.13522',
  terms: 'Table 5 from the Vero paper (arXiv:2608.13522, CC BY 4.0).',
  headline: 'Verified repository full-solve pass rate in code-and-proof mode across all 43 Lean 4 repositories, with proof-only pass rate and passed specifications in stats.',
  stats: {
    bitmasksCodeProof: { name: 'verified_bitmasks code-and-proof passes', unit: 'count', better: 'higher' },
    bitmasksProofOnly: { name: 'verified_bitmasks proof-only passes', unit: 'count', better: 'higher' },
    bitmasksTotal: { name: 'verified_bitmasks scored specifications', unit: 'count' },
    ironkvCodeProof: { name: 'verified_ironkv code-and-proof passes', unit: 'count', better: 'higher' },
    ironkvProofOnly: { name: 'verified_ironkv proof-only passes', unit: 'count', better: 'higher' },
    ironkvTotal: { name: 'verified_ironkv scored specifications', unit: 'count' },
    passedSpecs: { name: 'Code-and-Proof Passed Specifications', unit: 'count', better: 'higher' },
    proofOnlyPassRate: { name: 'Proof-Only Repository Pass Rate', unit: '%', better: 'higher' },
    proofOnlySpecs: { name: 'Proof-Only Passed Specifications', unit: 'count', better: 'higher' },
    totalSpend: { name: 'Total Code-and-Proof Spend', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.13522');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+5\b/i.test(t.caption) && /Cost per unit of progress/i.test(t.caption));
    if (!tbl) throw new Error('Vero Table 5 not found');
    const byAgent = new Map<string, { cpFull?: number; cpSpecs?: number; cpSpend?: number; poFull?: number; poSpecs?: number }>();
    for (const r of tbl.rows) {
      const agent = r[0]?.trim() ?? '';
      const mode = r[1]?.trim().toLowerCase() ?? '';
      if (!agent || /^Agent$/i.test(agent) || isRefRow(agent)) continue;
      const spend = firstNum(r[2]);
      const full = firstNum(r[3]);
      const specs = firstNum(r[5]);
      if (full === undefined) continue;
      const cur = byAgent.get(agent) ?? {};
      if (mode.includes('code')) {
        cur.cpFull = full;
        cur.cpSpecs = specs;
        cur.cpSpend = spend;
      } else if (mode.includes('proof')) {
        cur.poFull = full;
        cur.poSpecs = specs;
      }
      byAgent.set(agent, cur);
    }
    const instances = tables.find((t) => /^Table 4\b.*Per-instance pass counts/i.test(t.caption) &&
      t.rows[1]?.[0] === 'Instance');
    const details = new Map<string, Record<string, number>>();
    if (instances) {
      for (const [label, key] of [['verified_bitmasks', 'bitmasks'], ['verified_ironkv', 'ironkv']]) {
        const r = instances.rows.find((row) => row[0] === label);
        if (!r) continue;
        for (let c = 1; c < instances.rows[0].length; c += 2) {
          const agent = instances.rows[0][c]?.trim();
          if (!byAgent.has(agent) || instances.rows[1][c] !== 'cp' || instances.rows[1][c + 1] !== 'po') continue;
          const cp = r[c]?.match(/^(\d+)\/(\d+)$/);
          const po = r[c + 1]?.match(/^(\d+)\/(\d+)$/);
          if (!cp || !po || cp[2] !== po[2] || Number(cp[1]) > Number(cp[2]) || Number(po[1]) > Number(po[2])) continue;
          const values = details.get(agent) ?? {};
          values[key + 'CodeProof'] = Number(cp[1]);
          values[key + 'ProofOnly'] = Number(po[1]);
          values[key + 'Total'] = Number(cp[2]);
          details.set(agent, values);
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [agent, d] of byAgent) {
      if (d.cpFull === undefined) continue;
      const isClaude = /^Claude/i.test(agent);
      const isGpt = /^GPT/i.test(agent);
      rows.push({
        model: guardSnapshot(agent),
        ...(isGpt ? { harness: 'Codex' } : isClaude ? { harness: 'Claude Code', setting: 'xhigh' } : {}),
        score: round((d.cpFull / TOTAL_INSTANCES) * 100, 2),
        ...(d.cpSpend !== undefined ? { cost: round(d.cpSpend / TOTAL_INSTANCES, 2) } : {}),
        metrics: {
          ...details.get(agent),
          ...(d.cpSpecs !== undefined ? { passedSpecs: d.cpSpecs } : {}),
          ...(d.poFull !== undefined ? { proofOnlyPassRate: round((d.poFull / TOTAL_INSTANCES) * 100, 2) } : {}),
          ...(d.poSpecs !== undefined ? { proofOnlySpecs: d.poSpecs } : {}),
          ...(d.cpSpend !== undefined ? { totalSpend: d.cpSpend } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
