// Mol-Instructions evaluates biomolecular instruction-following LLMs across description-guided molecule design, reagent prediction, forward reaction prediction, and retrosynthesis.
// Reads Table 4 from the Mol-Instructions arXiv HTML paper, reporting the plain unweighted mean BLEU (%) across all four molecular generation tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.08018';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mol-instructions',
  url: 'https://arxiv.org/abs/2306.08018',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean BLEU (%) across all four molecular generation tasks (Description-guided Molecule Design, Reagent Prediction, Forward Reaction Prediction, and Retrosynthesis) from Table 4, with mean Exact Match, MACCS FTS, and Validity in stats.',
  parts: {
    descDesign: 'Description-guided Molecule Design (BLEU)',
    reagent: 'Reagent Prediction (BLEU)',
    forwardReaction: 'Forward Reaction Prediction (BLEU)',
    retrosynthesis: 'Retrosynthesis (BLEU)',
  },
  stats: {
    exact: { name: 'Mean Exact Match', unit: '%', better: 'higher' },
    maccsFts: { name: 'Mean MACCS FTS', unit: '%', better: 'higher' },
    validity: { name: 'Mean SMILES Validity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /BLEU/i.test(c)) && t[0]?.some((c) => /MACCS/i.test(c)),
    );
    if (!table) throw new Error('Mol-Instructions Table 4 missing');
    const secKey = (s: string): string | null => {
      if (/Description-guided/i.test(s)) return 'descDesign';
      if (/Reagent/i.test(s)) return 'reagent';
      if (/Forward Reaction/i.test(s)) return 'forwardReaction';
      if (/Retrosynthesis/i.test(s)) return 'retrosynthesis';
      return null;
    };
    let cur: string | null = null;
    const byModel = new Map<string, { bleu: Record<string, number>; exact: number[]; maccs: number[]; valid: number[] }>();
    for (const r of table.slice(1)) {
      if (r[0] === r[1]) {
        cur = secKey(r[0] ?? '');
        continue;
      }
      if (!cur) continue;
      let model = (r[0] ?? '').trim();
      if (!model) continue;
      if (model === 'Ours') model = 'Mol-Instructions (LLaMA-7B)';
      if (model === 'LLama') model = 'LLaMA';
      const exact = num(r[1]);
      const bleu = num(r[2]);
      const maccs = num(r[5]);
      const valid = num(r[7]);
      if (bleu === undefined) continue;
      const rec = byModel.get(model) ?? { bleu: {}, exact: [], maccs: [], valid: [] };
      rec.bleu[cur] = r2(bleu * 100);
      if (exact !== undefined) rec.exact.push(exact * 100);
      if (maccs !== undefined) rec.maccs.push(maccs * 100);
      if (valid !== undefined) rec.valid.push(valid * 100);
      byModel.set(model, rec);
    }
    const keys = ['descDesign', 'reagent', 'forwardReaction', 'retrosynthesis'];
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (!keys.every((k) => k in rec.bleu)) continue;
      const vals = keys.map((k) => rec.bleu[k]);
      const metrics: Record<string, number> = { ...rec.bleu };
      if (rec.exact.length === 4) metrics.exact = r2(rec.exact.reduce((a, b) => a + b, 0) / 4);
      if (rec.maccs.length === 4) metrics.maccsFts = r2(rec.maccs.reduce((a, b) => a + b, 0) / 4);
      if (rec.valid.length === 4) metrics.validity = r2(rec.valid.reduce((a, b) => a + b, 0) / 4);
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / 4),
        metrics,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
