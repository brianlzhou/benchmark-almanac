// COPIOUS, Table 5 (T4507788), Overall F-score for CRF and Bi-LSTM. The training and evaluation section specifies 67 test documents and strict matching.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn } from '../lib/boards/doi-source-table.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6351503/';

export default {
  benchmark: 'copious-biodiversity-ner',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6351503/#T4507788',
  feed,
  static: 'paper',
  terms: 'The authors publish the COPIOUS results as an open access article. The ICLR 2025 workshop hosts the additional encoder comparison.',
  headline: 'The score is strict entity-level F1 on the COPIOUS test set. Both the entity boundaries and the type must match.',
  parts: {
    geo: 'Geographical location',
    taxon: 'Taxon',
    temporal: 'Temporal expression',
    habitat: 'Habitat',
    person: 'Person',
  },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    geo_precision: { name: 'Geographical location precision', unit: '%', better: 'higher' },
    geo_recall: { name: 'Geographical location recall', unit: '%', better: 'higher' },
    taxon_precision: { name: 'Taxon precision', unit: '%', better: 'higher' },
    taxon_recall: { name: 'Taxon recall', unit: '%', better: 'higher' },
    temporal_precision: { name: 'Temporal expression precision', unit: '%', better: 'higher' },
    temporal_recall: { name: 'Temporal expression recall', unit: '%', better: 'higher' },
    habitat_precision: { name: 'Habitat precision', unit: '%', better: 'higher' },
    habitat_recall: { name: 'Habitat recall', unit: '%', better: 'higher' },
    person_precision: { name: 'Person precision', unit: '%', better: 'higher' },
    person_recall: { name: 'Person recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    const base = await sourceTable(feed, 'b516235be3687b013678');
    const categories: Record<string, string> = {
      'Geographical Location': 'geo', 'Geo Loc': 'geo', Taxon: 'taxon',
      'Temporal Expression': 'temporal', 'Temp Exp': 'temporal', Habitat: 'habitat', Person: 'person',
    };
    const original = base.slice(1).filter(r => r[1] === 'Overall').map(([model, , p, r, f]) => {
      const metrics: Record<string, number> = { precision: numberIn(p), recall: numberIn(r) };
      for (const [m, label, prec, rec, score] of base.slice(1)) {
        if (m !== model || label === 'Overall') continue;
        const k = categories[label];
        metrics[k] = numberIn(score);
        metrics[k + '_precision'] = numberIn(prec);
        metrics[k + '_recall'] = numberIn(rec);
      }
      return { model, score: numberIn(f), metrics };
    });
    const link = 'https://ccai-papers.s3.us-east-1.amazonaws.com/iclr2025/37/paper.pdf';
    const lines = (await pdfText(link)).split(/\n/).map(line => line.trim().replace(/\s+/g, ' '));
    const heads = lines.flatMap((line, i) => line === 'NE Type DistilBERT ALBERT BERT-base RoBERTa DeBERTa BiodivBERT' ? [i] : []);
    if (heads.length !== 2) throw new Error('Missing COPIOUS comparison header');
    const labels = ['Taxon', 'Geo Loc', 'Temp Exp', 'Habitat', 'Person', 'OVERALL'];
    function block(start: number) {
      return labels.map((label, j) => {
        const line = lines[start + 1 + j].replace('Temp Expr ', 'Temp Exp ');
        if (!line.startsWith(label + ' ')) throw new Error('Expected COPIOUS row ' + label);
        const cells = line.slice(label.length + 1).split(' ');
        if (cells.length !== 6) throw new Error('Incomplete COPIOUS row');
        return cells;
      });
    }
    const f = block(heads[0]), pr = block(heads[1]);
    const encoders = lines[heads[0]].split(' ').slice(2).map((model, i) => {
      const metrics: Record<string, number> = {};
      labels.forEach((label, j) => {
        const k = label === 'OVERALL' ? '' : categories[label] + '_';
        if (k) metrics[categories[label]] = numberIn(f[j][i]);
        const [precision, recall] = pr[j][i].split('/');
        metrics[k + 'precision'] = numberIn(precision);
        metrics[k + 'recall'] = numberIn(recall);
      });
      return { model, score: numberIn(f[5][i]), link, metrics };
    });
    return checked([...original, ...encoders], 8);
  },
} satisfies Leaderboard;
