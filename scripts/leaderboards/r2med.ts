import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://r2med.github.io/#leaderboard';
const FEED = 'https://r2med.github.io/';

const board: Leaderboard = {
  benchmark: 'r2med',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  parts: {
    biology: { name: 'Biology', group: 'Dataset' },
    bioinformatics: { name: 'Bioinformatics', group: 'Dataset' },
    medical_sciences: { name: 'Medical Sciences', group: 'Dataset' },
    medxpert_qa: { name: 'MedXpertQA', group: 'Dataset' },
    medqa_diag: { name: 'MedQA-Diag', group: 'Dataset' },
    pmc_treatment: { name: 'PMC-Treatment', group: 'Dataset' },
    pmc_clinical: { name: 'PMC-Clinical', group: 'Dataset' },
    iiyi_clinical: { name: 'IIYi-Clinical', group: 'Dataset' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /Retriever/i.test(c.text)));
    if (!table) throw new Error('R2MED leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 13) continue;
      // Note: header has Rank, Work, Rewriter, Retriever, Reranker, Avg., 8 datasets; body rows omit Rank/merge Work
      const offset = r.length === 14 ? 1 : 0;
      const rewriter = cleanModelName(r[1 + offset]?.text ?? '');
      const retriever = cleanModelName(r[2 + offset]?.text ?? '');
      const reranker = cleanModelName(r[3 + offset]?.text ?? '');
      const score = num(r[4 + offset]?.text);
      if (score === undefined || !retriever || retriever === '-') continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['biology', 5 + offset],
        ['bioinformatics', 6 + offset],
        ['medical_sciences', 7 + offset],
        ['medxpert_qa', 8 + offset],
        ['medqa_diag', 9 + offset],
        ['pmc_treatment', 10 + offset],
        ['pmc_clinical', 11 + offset],
        ['iiyi_clinical', 12 + offset],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      const hasRewriter = !!rewriter && rewriter !== '-';
      const hasReranker = !!reranker && reranker !== '-';
      if (!hasRewriter && !hasReranker) {
        rows.push({
          model: guardSnapshot(retriever),
          score,
          metrics,
        });
      } else {
        const components = [hasRewriter ? guardSnapshot(rewriter) : '', guardSnapshot(retriever), hasReranker ? guardSnapshot(reranker) : ''].filter(Boolean);
        rows.push({
          model: components.join(' + '),
          models: components,
          score,
          metrics,
        });
      }
    }
    if (!rows.length) throw new Error('No R2MED rows parsed');
    return rows;
  },
};

export default board;
