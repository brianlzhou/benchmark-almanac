import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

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
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.21939');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Human-LLM structural alignment/i.test(t.caption));
    if (!t2) throw new Error('Beyond Value Benchmarks Table 2 not found');
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /stability/i.test(t.caption));
    const stabMap = new Map<string, { t0?: number; t07?: number }>();
    if (t1) {
      for (const r of t1.rows) {
        const m = r[1]?.trim() ?? '';
        const t0 = firstNum(r[2]);
        const t07 = firstNum(r[4]);
        if (m && !isRefRow(m) && (t0 !== undefined || t07 !== undefined)) {
          stabMap.set(m, { t0, t07 });
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || raw === 'LLM' || isRefRow(raw)) continue;
      const phi07 = firstNum(r[4]);
      if (phi07 === undefined) continue;
      const phi0 = firstNum(r[2]);
      const rho0 = firstNum(r[3]);
      const rho07 = firstNum(r[5]);
      const stab = stabMap.get(raw);
      rows.push({
        model: guardSnapshot(raw),
        score: round(phi07 * 100, 1),
        metrics: {
          ...(phi0 !== undefined ? { phiT0: round(phi0 * 100, 1) } : {}),
          ...(rho07 !== undefined ? { rsaT07: rho07 } : {}),
          ...(rho0 !== undefined ? { rsaT0: rho0 } : {}),
          ...(stab?.t07 !== undefined ? { stabilityT07: stab.t07 } : {}),
          ...(stab?.t0 !== undefined ? { stabilityT0: stab.t0 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
