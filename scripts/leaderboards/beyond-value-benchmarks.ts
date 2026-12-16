import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

function coefficient(cell: string) {
  if (!/^-?\d+(?:\.\d+)?$/.test(cell) || Math.abs(Number(cell)) > 1) throw new Error('Invalid Beyond Value coefficient');
  return Number(cell);
}

export function beyondValueRows(html: string): LeaderboardRow[] {
  const tables = parseLtxTables(html);
  function read(caption: RegExp, expected: string[]) {
    const matches = tables.filter((t) => caption.test(t.caption));
    if (matches.length !== 1) throw new Error('Missing or duplicate Beyond Value table');
    const [header, ...rows] = matches[0].rows;
    if (JSON.stringify(header) !== JSON.stringify(expected) || rows.length !== 12 ||
        rows.some((r) => r.length !== header.length || !r[1]) || new Set(rows.map((r) => r[1])).size !== 12)
      throw new Error('Beyond Value table changed');
    return rows;
  }
  const stable = read(/Table\s+1\b.*stability/i,
    ['Family', 'LLM', 'r stab , T = 0', 'ρ stab , T = 0', 'r stab , T = 0.7', 'ρ stab , T = 0.7']);
  const alignment = read(/Table\s+2\b.*Human-LLM structural alignment/i,
    ['Family', 'LLM', 'ϕ T = 0', 'ρ T = 0', 'ϕ T = 0.7', 'ρ T = 0.7', 'Note']);
  // Table 1 reports two different stability measures. Table 2's rho measures agreement with humans.
  const byName = new Map(stable.map((r) => [r[1], r.slice(2).map(coefficient)]));
  const rows: LeaderboardRow[] = [];
  for (const [, raw, phi0, rho0, phi07, rho07, note] of alignment) {
    const stability = byName.get(raw);
    if (!stability) throw new Error('No Beyond Value stability for ' + raw);
    if (raw === 'Qwen3-32B' || raw === 'Qwen3-8B') {
      if ([phi0, rho0, phi07, rho07].every((s) => s === '-') && note.startsWith('Degenerate')) continue;
      throw new Error('Review changed Qwen alignment');
    }
    const [stabilityT0, rankStabilityT0, stabilityT07, rankStabilityT07] = stability;
    const degenerate = raw === 'Gemini-3-Flash-Preview';
    if (degenerate && !(phi0 === '-' && rho0 === '-' && note.startsWith('Degenerate')))
      throw new Error('Review changed Gemini alignment');
    rows.push({
      model: guardSnapshot(raw), score: round(coefficient(phi07) * 100, 1),
      metrics: {
        ...(!degenerate ? { phiT0: round(coefficient(phi0) * 100, 1) } : {}),
        rsaT07: coefficient(rho07),
        ...(!degenerate ? { rsaT0: coefficient(rho0) } : {}),
        stabilityT07, stabilityT0, rankStabilityT07, rankStabilityT0,
      },
    });
  }
  if (rows.length !== 10) throw new Error('Review changed Beyond Value model coverage');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'beyond-value-benchmarks',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.21939',
  feed: 'https://arxiv.org/html/2606.21939',
  terms: 'Tables 1 and 2 from the Beyond Value Benchmarks paper (arXiv:2606.21939, CC BY 4.0).',
  headline: 'Human-LLM structural value alignment (Procrustes configuration correlation phi at T = 0.7) scaled to percentage across non-degenerate models.',
  stats: {
    phiT0: { name: 'Procrustes phi (T = 0)', unit: '%', better: 'higher' },
    rsaT07: { name: 'RSA Spearman rho (T = 0.7)', unit: 'score', better: 'higher' },
    rsaT0: { name: 'RSA Spearman rho (T = 0)', unit: 'score', better: 'higher' },
    stabilityT07: { name: 'Replicate stability Pearson r (T = 0.7)', unit: 'score', better: 'higher' },
    stabilityT0: { name: 'Replicate stability Pearson r (T = 0)', unit: 'score', better: 'higher' },
    rankStabilityT07: { name: 'Replicate rank stability Spearman rho (T = 0.7)', unit: 'score', better: 'higher' },
    rankStabilityT0: { name: 'Replicate rank stability Spearman rho (T = 0)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return beyondValueRows(await fetchArxivHtml('2606.21939'));
  },
};

export default board;
