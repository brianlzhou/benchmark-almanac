// Zheng et al., JACS, Figure 5c, printed page 18054 (PDF page 7), overall F1, precision and recall for automated processes 2 and 3.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://yaghi.berkeley.edu/pdfPublications/23gptmining.pdf';

export default {
  benchmark: 'zheng-mof-synthesis-extraction',
  url: 'https://doi.org/10.1021/jacs.3c05819',
  feed,
  static: 'paper',
  terms: 'The authors host their published JACS article on the Berkeley project site. The importer checks the PDF digest before using the printed values.',
  headline: 'The authors report average F1 over 11 extraction fields on the full corpus. Both systems select source text automatically.',
  parts: {
    compound: 'Compound name',
    source: 'Metal source',
    amount: 'Metal amount',
    linker: 'Linker',
    linkerAmount: 'Linker amount',
    modulator: 'Modulator',
    modulatorAmount: 'Modulator amount or volume',
    solvent: 'Solvent',
    volume: 'Solvent volume',
    temperature: 'Reaction temperature',
    time: 'Reaction time',
  },
  stats: {
    precision: { name: 'Average precision', unit: '%', better: 'higher' },
    recall: { name: 'Average recall', unit: '%', better: 'higher' },
    seconds: { name: 'Time per paper', unit: 'seconds', better: 'lower' },
    code: { name: 'Code run time per paper', unit: 'seconds', better: 'lower' },
    embedding: { name: 'Embedding time per paper', unit: 'seconds', better: 'lower' },
    compound_precision: { name: 'Compound name precision', unit: '%', better: 'higher' },
    compound_recall: { name: 'Compound name recall', unit: '%', better: 'higher' },
    source_precision: { name: 'Metal source precision', unit: '%', better: 'higher' },
    source_recall: { name: 'Metal source recall', unit: '%', better: 'higher' },
    amount_precision: { name: 'Metal amount precision', unit: '%', better: 'higher' },
    amount_recall: { name: 'Metal amount recall', unit: '%', better: 'higher' },
    linker_precision: { name: 'Linker precision', unit: '%', better: 'higher' },
    linker_recall: { name: 'Linker recall', unit: '%', better: 'higher' },
    linkerAmount_precision: { name: 'Linker amount precision', unit: '%', better: 'higher' },
    linkerAmount_recall: { name: 'Linker amount recall', unit: '%', better: 'higher' },
    modulator_precision: { name: 'Modulator precision', unit: '%', better: 'higher' },
    modulator_recall: { name: 'Modulator recall', unit: '%', better: 'higher' },
    modulatorAmount_precision: { name: 'Modulator amount or volume precision', unit: '%', better: 'higher' },
    modulatorAmount_recall: { name: 'Modulator amount or volume recall', unit: '%', better: 'higher' },
    solvent_precision: { name: 'Solvent precision', unit: '%', better: 'higher' },
    solvent_recall: { name: 'Solvent recall', unit: '%', better: 'higher' },
    volume_precision: { name: 'Solvent volume precision', unit: '%', better: 'higher' },
    volume_recall: { name: 'Solvent volume recall', unit: '%', better: 'higher' },
    temperature_precision: { name: 'Reaction temperature precision', unit: '%', better: 'higher' },
    temperature_recall: { name: 'Reaction temperature recall', unit: '%', better: 'higher' },
    time_precision: { name: 'Reaction time precision', unit: '%', better: 'higher' },
    time_recall: { name: 'Reaction time recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    // These values are printed in a raster figure. Reject revisions until checked visually.
    const digest = createHash('sha256').update(new Uint8Array(await fetchBytes(feed))).digest('hex');
    if (digest !== 'd53907347402f66a0cfed844af33edb792e1d19888bae150d178567d561e1a7f') {
      throw new Error('The source figure must be checked again');
    }
    const fields = [
      'compound', 'source', 'amount', 'linker', 'linkerAmount', 'modulator',
      'modulatorAmount', 'solvent', 'volume', 'temperature', 'time',
    ];
    // Figure 5c prints whole-corpus fractions to two decimals. Figure 5d gives
    // individual percentages. Do not recompute the aggregate from rounded cells.
    const data = [
      {
        model: 'ChatGPT Chemistry Assistant, process 2', setting: 'Automatic paragraph classification',
        score: 95, precision: 97, recall: 92, seconds: 69.2, code: 69.2,
        p: [98.43, 99.21, 97.43, 98.37, 97.93, 95.14, 96.33, 98.79, 96.36, 96.11, 97.43],
        r: [96.53, 96.30, 93.51, 93.05, 91.47, 88.08, 85.99, 93.97, 86.65, 94.34, 93.64],
        f: [97.47, 97.73, 95.43, 95.63, 94.59, 91.47, 90.87, 96.32, 91.25, 95.22, 95.50],
      },
      {
        model: 'ChatGPT Chemistry Assistant, process 3', setting: 'Embedding search and filtering',
        score: 92, precision: 95, recall: 90, seconds: 56.8, code: 41.8, embedding: 15.0,
        p: [98.58, 98.05, 92.55, 98.14, 91.61, 95.08, 94.50, 97.74, 92.53, 94.77, 93.68],
        r: [95.39, 94.24, 88.29, 92.12, 86.87, 89.33, 86.45, 92.35, 81.02, 91.23, 88.80],
        f: [96.96, 96.11, 90.37, 95.04, 89.18, 92.11, 90.30, 94.97, 86.39, 92.97, 91.18],
      },
    ];
    return checked(data.map(v => {
      const metrics: Record<string, number> = { precision: v.precision, recall: v.recall, seconds: v.seconds, code: v.code };
      if (v.embedding !== undefined) metrics.embedding = v.embedding;
      fields.forEach((key, i) => {
        metrics[key] = v.f[i];
        metrics[key + '_precision'] = v.p[i];
        metrics[key + '_recall'] = v.r[i];
      });
      return { model: v.model, setting: v.setting, score: v.score, metrics };
    }), 2);
  },
} satisfies Leaderboard;
