// BioRED Table 6 (TB6), +Relation type, All and seven entity pair columns.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9487702/';

export default {
  benchmark: 'biored',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9487702/#TB6',
  feed,
  static: 'paper',
  terms: 'The authors publish this open access paper under CC BY-NC 4.0 at https://doi.org/10.1093/bib/bbac282.',
  headline: 'BioRED reports F1 for extracting both the entity pair and its relation type. A stricter evaluation also requires the novelty label.',
  parts: {
    gd: 'Gene and disease', gg: 'Gene and gene', gc: 'Gene and chemical', dv: 'Disease and variant',
    cd: 'Chemical and disease', cv: 'Chemical and variant', cc: 'Chemical and chemical',
  },
  stats: {
    pair: { name: 'Entity pair F1', unit: '%', better: 'higher' },
    novel: { name: 'Relation F1 with novelty', unit: '%', better: 'higher' },
    pair_gd: { name: 'Entity pair F1 for gene and disease', unit: '%', better: 'higher' },
    pair_gg: { name: 'Entity pair F1 for two genes', unit: '%', better: 'higher' },
    pair_gc: { name: 'Entity pair F1 for gene and chemical', unit: '%', better: 'higher' },
    pair_dv: { name: 'Entity pair F1 for disease and variant', unit: '%', better: 'higher' },
    pair_cd: { name: 'Entity pair F1 for chemical and disease', unit: '%', better: 'higher' },
    pair_cv: { name: 'Entity pair F1 for chemical and variant', unit: '%', better: 'higher' },
    pair_cc: { name: 'Entity pair F1 for two chemicals', unit: '%', better: 'higher' },
    novel_gd: { name: 'Relation and novelty F1 for gene and disease', unit: '%', better: 'higher' },
    novel_gg: { name: 'Relation and novelty F1 for two genes', unit: '%', better: 'higher' },
    novel_gc: { name: 'Relation and novelty F1 for gene and chemical', unit: '%', better: 'higher' },
    novel_dv: { name: 'Relation and novelty F1 for disease and variant', unit: '%', better: 'higher' },
    novel_cd: { name: 'Relation and novelty F1 for chemical and disease', unit: '%', better: 'higher' },
    novel_cv: { name: 'Relation and novelty F1 for chemical and variant', unit: '%', better: 'higher' },
    novel_cc: { name: 'Relation and novelty F1 for two chemicals', unit: '%', better: 'higher' },
  },
  async fetch() {
    const t = await sourceTable(feed, '7e18d78bdefc924230de');
    const pairs = ['gd', 'gg', 'gc', 'dv', 'cd', 'cv', 'cc'];
    return checked(t.slice(3, 5).map((row, i) => {
      if (row[1] !== t[i + 1][1] || row[1] !== t[i + 5][1]) throw new Error('Unaligned BioRED rows');
      const metrics: Record<string, number> = {};
      for (const [key, r] of [['pair', t[i + 1]], ['novel', t[i + 5]]] as const) {
        metrics[key] = numberIn(r[2]);
        pairs.forEach((p, j) => { metrics[key + '_' + p] = numberIn(r[j + 3]); });
      }
      pairs.forEach((p, j) => { metrics[p] = numberIn(row[j + 3]); });
      return { model: row[1], score: numberIn(row[2]), metrics };
    }), 2);
  },
} satisfies Leaderboard;
