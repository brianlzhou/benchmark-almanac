import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13020';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact checkpoints from the appendix model table of arXiv:2606.13020
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'o3-mini': { model: 'o3-mini', setting: 'medium' },
  'qwen3-30b': { model: 'Qwen3-30B-A3B-Instruct-2507' },
  'olmo-3.1-32b': { model: 'OLMo-3.1-32B-Instruct' },
};

function parseNlObf(cell: string): [number, number] | null {
  const m = cell.match(/^(\d+(?:\.\d+)?)\s*(?:→|->).*?(\d+(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const nl = Number(m[1]);
  const obf = Number(m[2]);
  return Number.isFinite(nl) && Number.isFinite(obf) ? [nl, obf] : null;
}

function meanAll(cells: string[]): { nl: number; obf: number; all: number; ded: number; ind: number; cau: number } | null {
  const pairs = cells.slice(2, 8).map((c) => parseNlObf(c.trim()));
  if (pairs.length < 6 || pairs.some((p) => !p)) return null;
  const ps = pairs as [number, number][];
  const nl = ps.reduce((a, p) => a + p[0], 0) / 6;
  const obf = ps.reduce((a, p) => a + p[1], 0) / 6;
  const ded = (ps[0][0] + ps[0][1] + ps[1][0] + ps[1][1]) / 4;
  const ind = (ps[2][0] + ps[2][1] + ps[3][0] + ps[3][1]) / 4;
  const cau = (ps[4][0] + ps[4][1] + ps[5][0] + ps[5][1]) / 4;
  return {
    nl: round(nl),
    obf: round(obf),
    all: round((nl + obf) / 2),
    ded: round(ded),
    ind: round(ind),
    cau: round(cau),
  };
}

const board: Leaderboard = {
  benchmark: 'scir',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Unweighted mean direct CoT accuracy (%) across all 12 track-by-tier-by-rendering cells (Deduction, Induction, and Causal across Easy and Hard tiers in NL and Obfuscated renderings) from Table 1 of arXiv:2606.13020. NL and Obfuscated averages are in parts and per-track CoT averages plus neuro-symbolic (NS) and SymbCoT means are in stats.',
  headline: 'Mean direct CoT accuracy across 3 scientific reasoning tracks, 2 tiers, and 2 renderings (Table 1)',
  parts: {
    nlAvg: { name: 'Natural Language (CoT)', unit: '%', better: 'higher', note: 'Mean CoT accuracy across 6 natural-language track-tier cells (Table 1)' },
    obfAvg: { name: 'Obfuscated (CoT)', unit: '%', better: 'higher', note: 'Mean CoT accuracy across 6 obfuscated scientific-text cells (Table 1)' },
  },
  stats: {
    deductionAvg: { name: 'Deduction (CoT)', unit: '%', better: 'higher', note: 'Mean CoT accuracy across Easy and Hard, NL and Obfuscated Deduction (Table 1)' },
    inductionAvg: { name: 'Induction (CoT)', unit: '%', better: 'higher', note: 'Mean CoT accuracy across Easy and Hard, NL and Obfuscated Induction (Table 1)' },
    causalAvg: { name: 'Causal (CoT)', unit: '%', better: 'higher', note: 'Mean CoT accuracy across Easy and Hard, NL and Obfuscated Causal (Table 1)' },
    nsAvg: { name: 'Neuro-Symbolic (NS)', unit: '%', better: 'higher', note: 'Mean accuracy with external symbolic solver across all 12 cells (Table 1)' },
    symbCotAvg: { name: 'SymbCoT', unit: '%', better: 'higher', note: 'Mean SymbCoT prompting accuracy across all 12 cells (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /SciR/i.test(t.caption));
    if (!t1) throw new Error('scir: Table 1 not found');

    // Data starts right after the Random chance row, in groups of 3 (CoT, NS, SymbCoT)
    const dataRows = t1.rows.filter((r) => /^(?:CoT|NS|SymbCoT)$/i.test(r[1]?.trim() ?? ''));
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i + 2 < dataRows.length; i += 3) {
      const grp = dataRows.slice(i, i + 3);
      const rawName = (grp.map((r) => r[0]?.trim() ?? '').find(Boolean) ?? '')
        .replace(/-\s+/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
      if (!rawName) continue;

      const cotRow = grp.find((r) => /^CoT$/i.test(r[1]?.trim() ?? ''));
      const nsRow = grp.find((r) => /^NS$/i.test(r[1]?.trim() ?? ''));
      const symRow = grp.find((r) => /^SymbCoT$/i.test(r[1]?.trim() ?? ''));
      if (!cotRow) continue;

      const cot = meanAll(cotRow);
      if (!cot) continue;
      const ns = nsRow ? meanAll(nsRow) : null;
      const sym = symRow ? meanAll(symRow) : null;

      const metrics: Record<string, number> = {
        nlAvg: cot.nl,
        obfAvg: cot.obf,
        deductionAvg: cot.ded,
        inductionAvg: cot.ind,
        causalAvg: cot.cau,
      };
      if (ns) metrics.nsAvg = ns.all;
      if (sym) metrics.symbCotAvg = sym.all;

      const mapped = MODEL_MAP[rawName.toLowerCase()];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(rawName),
        setting: mapped?.setting,
        score: cot.all,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
