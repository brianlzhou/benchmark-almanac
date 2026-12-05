// Autoformalization in the Wild (arXiv:2502.12065, EMNLP 2025 Best Resource Paper): Assessing LLMs on Real-World
// Mathematical Definitions in Isabelle/HOL across Def_Wiki-Test (46 definitions) and Def_ArXiv (30 definitions).
// Reads Table 2 from arXiv HTML and computes item-weighted Pass rate across the 76 test definitions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2502.12065';
const N_WIKI = 46;
const N_ARXIV = 30;
const N_TOTAL = N_WIKI + N_ARXIV;

const board: Leaderboard = {
  benchmark: 'autoformalization-in-the-wild',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.90/',
  feed: `${FEED} (Table 2, Def_Wiki-Test and Def_ArXiv)`,
  terms: PAPER_TERMS,
  headline: 'Item-weighted Isabelle/HOL pass rate across the 46 Def_Wiki-Test and 30 Def_ArXiv real-world definitions.',
  aliases: {
    'DeepSeekMath-7B': 'deepseek-math-7b-instruct',
  },
  parts: {
    defWiki: { name: 'Def_Wiki-Test (46 definitions)', unit: '%', better: 'higher' },
    defArxiv: { name: 'Def_ArXiv (30 definitions)', unit: '%', better: 'higher' },
  },
  stats: {
    feo: { name: 'First Error Occurrence (FEO)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);
    const t2 = tbls.find(
      (g) =>
        g.length >= 20 &&
        g[0]?.[0] === 'Prompt Strategy' &&
        g[0]?.[1] === 'Model' &&
        g.some((r) => r[0] === 'Def_Wiki-Test') &&
        g.some((r) => r[0] === 'Def_ArXiv'),
    );
    if (!t2) throw new Error('Autoformalization in the Wild Table 2 not found');

    const byKey = new Map<string, { model: string; setting: string; wikiPass?: number; arxivPass?: number; wikiFeo?: number; arxivFeo?: number }>();
    let section = '';
    let lastModel = '';

    for (const r of t2.slice(1)) {
      const c0 = r[0]?.trim() ?? '';
      const c1 = r[1]?.trim() ?? '';
      if (c0 === c1 && (c0 === 'miniF2F-Test' || c0 === 'Def_Wiki-Test' || c0 === 'Def_ArXiv')) {
        section = c0;
        lastModel = '';
        continue;
      }
      if (section !== 'Def_Wiki-Test' && section !== 'Def_ArXiv') continue;
      if (c1) lastModel = c1 === 'GPT-4o' ? 'gpt-4o-2024-05-13' : c1; // autoformalization.py uses gpt-4o-2024-05-13
      if (!c0 || !lastModel) continue;

      const setting = c0 === 'ZS' ? 'Zero-shot' : c0 === 'ZS + Binary' ? 'Zero-shot + binary refinement' : c0;
      const k = `${lastModel}\0${setting}`;
      const rec = byKey.get(k) ?? { model: lastModel, setting };
      const pass = numberCell(r[2]);
      const feo = numberCell(r[3]);
      if (section === 'Def_Wiki-Test') {
        rec.wikiPass = pass;
        rec.wikiFeo = feo;
      } else {
        rec.arxivPass = pass;
        rec.arxivFeo = feo;
      }
      byKey.set(k, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const rec of byKey.values()) {
      if (rec.wikiPass === undefined || rec.arxivPass === undefined) continue;
      const score = Math.round(((N_WIKI * rec.wikiPass + N_ARXIV * rec.arxivPass) / N_TOTAL) * 100) / 100;
      const metrics: Record<string, number> = {
        defWiki: rec.wikiPass,
        defArxiv: rec.arxivPass,
      };
      if (rec.wikiFeo !== undefined && rec.arxivFeo !== undefined) {
        metrics.feo = Math.round(((N_WIKI * rec.wikiFeo + N_ARXIV * rec.arxivFeo) / N_TOTAL) * 100) / 100;
      }
      rows.push({
        model: rec.model,
        setting: rec.setting,
        score,
        metrics,
      });
    }

    return checked(rows, 6);
  },
};

export default board;
