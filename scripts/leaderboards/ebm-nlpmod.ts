// Hu et al., Bioinformatics btad542, Tables 5 and 6, EBM-NLPmod column, Overall P/R/F1. The captions specify standalone exact entity extraction and end-to-end entity extraction.
import type { Leaderboard } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10500081/';

export default {
  benchmark: 'ebm-nlpmod',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10500081/#btad542-T5',
  feed,
  static: 'paper',
  terms: 'Hu and colleagues published these tables under CC BY 4.0 in Bioinformatics. PubMed Central hosts the article.',
  headline: 'Hu and colleagues report micro F1 for exact entity matches on EBM-NLPmod. They use five-fold cross-validation on 500 abstracts.',
  parts: {
    p: 'Participant',
    i: 'Intervention',
    c: 'Comparator',
    o: 'Outcome',
  },
  stats: {
    precision: { name: 'Entity micro precision', unit: '%', better: 'higher' },
    recall: { name: 'Entity micro recall', unit: '%', better: 'higher' },
    tokenF1: { name: 'Token-level F1', unit: '%', better: 'higher' },
    abstracts: { name: 'Abstracts', unit: 'count' },
    entities: { name: 'Annotated entities', unit: 'count' },
    folds: { name: 'Cross-validation folds', unit: 'count' },
    p_precision: { name: 'Participant precision', unit: '%', better: 'higher' },
    p_recall: { name: 'Participant recall', unit: '%', better: 'higher' },
    i_precision: { name: 'Intervention precision', unit: '%', better: 'higher' },
    i_recall: { name: 'Intervention recall', unit: '%', better: 'higher' },
    c_precision: { name: 'Comparator precision', unit: '%', better: 'higher' },
    c_recall: { name: 'Comparator recall', unit: '%', better: 'higher' },
    o_precision: { name: 'Outcome precision', unit: '%', better: 'higher' },
    o_recall: { name: 'Outcome recall', unit: '%', better: 'higher' },
    bg_precision: { name: 'Table 6, BG precision', unit: '%', better: 'higher' },
    bg_recall: { name: 'Table 6, BG recall', unit: '%', better: 'higher' },
    bg_f1: { name: 'Table 6, BG F1', unit: '%', better: 'higher' },
    mt_precision: { name: 'Table 6, MT precision', unit: '%', better: 'higher' },
    mt_recall: { name: 'Table 6, MT recall', unit: '%', better: 'higher' },
    mt_f1: { name: 'Table 6, MT F1', unit: '%', better: 'higher' },
    rs_precision: { name: 'Table 6, RS precision', unit: '%', better: 'higher' },
    rs_recall: { name: 'Table 6, RS recall', unit: '%', better: 'higher' },
    rs_f1: { name: 'Table 6, RS F1', unit: '%', better: 'higher' },
    cc_precision: { name: 'Table 6, CC precision', unit: '%', better: 'higher' },
    cc_recall: { name: 'Table 6, CC recall', unit: '%', better: 'higher' },
    cc_f1: { name: 'Table 6, CC F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const grids = tables(html).map(grid);
    const corpus = reviewedTable(grids, 'de86dd3d90f8631116db')[1];
    const ner = reviewedTable(grids, 'a7f537321be4a25055f4');
    const pipeline = reviewedTable(grids, '0dc798bf65828a355e03');
    const prose = text(html).replace(/\s+/g, ' ');
    const token = prose.match(/The token-level F1 score for the EBM-NLP\s*mod dataset, COVID-19 dataset, and AD dataset, was (0\.\d+)/);
    if (!token || !prose.includes('five-fold cross-validation')) throw new Error('Missing EBM-NLPmod evaluation protocol');
    const percent = (s: string) => Number((100 * numberIn(s)).toFixed(1));
    return checked([ner, pipeline].map((table, index) => {
      const [precision, recall, score] = table[6][1].split('/').map(percent);
      const metrics: Record<string, number> = {
        precision, recall, entities: numberIn(corpus[5]), abstracts: numberIn(corpus[6]), folds: 5,
      };
      if (index === 1) metrics.tokenF1 = percent(token[1]);
      for (const [label, cell] of table.slice(2, 6)) {
        const key = label.toLowerCase();
        const [p, r, f] = cell.split('/').map(percent);
        metrics[key + '_precision'] = p;
        metrics[key + '_recall'] = r;
        // The two tables print different class labels. Do not infer an equivalence.
        metrics[index === 0 ? key : key + '_f1'] = f;
      }
      return {
        model: index === 0 ? 'PubMedBERT PICO NER' : 'Prompt-based section classifier + PubMedBERT PICO NER',
        setting: 'Five-fold cross-validation', score, metrics,
      };
    }), 2);
  },
} satisfies Leaderboard;
