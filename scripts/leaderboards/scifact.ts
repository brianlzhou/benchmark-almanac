import { publishedArxiv, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] & {
  blocks: {
    anchor: string;
    digest: string;
    rows: number[];
    model: number;
    score: number;
    names: Record<number, string>;
    settings: Record<number, string>;
  }[];
} = {
  benchmark: 'scifact',
  paper: '2004.14974',
  terms: 'Results from Tables 4, 6 and 7 of arXiv:2004.14974. The paper lists CC BY 4.0.',
  headline:
    'Table 4 reports open-retrieval abstract label and rationale micro-F1 on the test set, in points. Subscripts are bootstrap standard deviations. Both systems retrieve their own evidence.',
  blocks: [
    {
      anchor: 'S6.T4',
      digest: 'cdd4e7d94ac446c73bc9',
      rows: [7, 8],
      model: 1,
      score: 15,
      names: { '7': 'VeriSci (FEVER training)', '8': 'VeriSci' },
      settings: { '7': 'Open retrieval, zero-shot', '8': 'Open retrieval, SciFact training' },
    },
  ],
  stats: {
    selectionP: { name: 'Sentence selection precision', unit: 'score', better: 'higher' },
    selectionR: { name: 'Sentence selection recall', unit: 'score', better: 'higher' },
    selectionF1: { name: 'Sentence selection F1', unit: 'score', better: 'higher' },
    selectionF1Sd: { name: 'Sentence selection F1 standard deviation', unit: 'score' },
    selectionLabelP: { name: 'Sentence selection and label precision', unit: 'score', better: 'higher' },
    selectionLabelR: { name: 'Sentence selection and label recall', unit: 'score', better: 'higher' },
    selectionLabelF1: { name: 'Sentence selection and label F1', unit: 'score', better: 'higher' },
    selectionLabelF1Sd: { name: 'Sentence selection and label F1 standard deviation', unit: 'score' },
    labelP: { name: 'Abstract label precision', unit: 'score', better: 'higher' },
    labelR: { name: 'Abstract label recall', unit: 'score', better: 'higher' },
    labelF1: { name: 'Abstract label F1', unit: 'score', better: 'higher' },
    labelF1Sd: { name: 'Abstract label F1 standard deviation', unit: 'score' },
    labelRationaleP: { name: 'Abstract label and rationale precision', unit: 'score', better: 'higher' },
    labelRationaleR: { name: 'Abstract label and rationale recall', unit: 'score', better: 'higher' },
    labelRationaleF1Sd: { name: 'Abstract label and rationale F1 standard deviation', unit: 'score' },
    bootSelectionP: { name: 'Test bootstrap mean, sentence selection precision', unit: 'score', better: 'higher' },
    bootSelectionPSd: { name: 'Test bootstrap standard deviation, sentence selection precision', unit: 'score' },
    bootSelectionR: { name: 'Test bootstrap mean, sentence selection recall', unit: 'score', better: 'higher' },
    bootSelectionRSd: { name: 'Test bootstrap standard deviation, sentence selection recall', unit: 'score' },
    bootSelectionF1: { name: 'Test bootstrap mean, sentence selection F1', unit: 'score', better: 'higher' },
    bootSelectionLabelP: {
      name: 'Test bootstrap mean, sentence selection and label precision',
      unit: 'score',
      better: 'higher',
    },
    bootSelectionLabelPSd: {
      name: 'Test bootstrap standard deviation, sentence selection and label precision',
      unit: 'score',
    },
    bootSelectionLabelR: {
      name: 'Test bootstrap mean, sentence selection and label recall',
      unit: 'score',
      better: 'higher',
    },
    bootSelectionLabelRSd: { name: 'Test bootstrap standard deviation, sentence selection and label recall', unit: 'score' },
    bootSelectionLabelF1: { name: 'Test bootstrap mean, sentence selection and label F1', unit: 'score', better: 'higher' },
    bootLabelP: { name: 'Test bootstrap mean, abstract label precision', unit: 'score', better: 'higher' },
    bootLabelPSd: { name: 'Test bootstrap standard deviation, abstract label precision', unit: 'score' },
    bootLabelR: { name: 'Test bootstrap mean, abstract label recall', unit: 'score', better: 'higher' },
    bootLabelRSd: { name: 'Test bootstrap standard deviation, abstract label recall', unit: 'score' },
    bootLabelF1: { name: 'Test bootstrap mean, abstract label F1', unit: 'score', better: 'higher' },
    bootLabelRationaleP: {
      name: 'Test bootstrap mean, abstract label and rationale precision',
      unit: 'score',
      better: 'higher',
    },
    bootLabelRationalePSd: {
      name: 'Test bootstrap standard deviation, abstract label and rationale precision',
      unit: 'score',
    },
    bootLabelRationaleR: {
      name: 'Test bootstrap mean, abstract label and rationale recall',
      unit: 'score',
      better: 'higher',
    },
    bootLabelRationaleRSd: { name: 'Test bootstrap standard deviation, abstract label and rationale recall', unit: 'score' },
    bootLabelRationaleF1: { name: 'Test bootstrap mean, abstract label and rationale F1', unit: 'score', better: 'higher' },
    devSelectionP: { name: 'Development, sentence selection precision', unit: 'score', better: 'higher' },
    devSelectionPSd: { name: 'Development standard deviation, sentence selection precision', unit: 'score' },
    devSelectionR: { name: 'Development, sentence selection recall', unit: 'score', better: 'higher' },
    devSelectionRSd: { name: 'Development standard deviation, sentence selection recall', unit: 'score' },
    devSelectionF1: { name: 'Development, sentence selection F1', unit: 'score', better: 'higher' },
    devSelectionF1Sd: { name: 'Development standard deviation, sentence selection F1', unit: 'score' },
    devSelectionLabelP: { name: 'Development, sentence selection and label precision', unit: 'score', better: 'higher' },
    devSelectionLabelPSd: { name: 'Development standard deviation, sentence selection and label precision', unit: 'score' },
    devSelectionLabelR: { name: 'Development, sentence selection and label recall', unit: 'score', better: 'higher' },
    devSelectionLabelRSd: { name: 'Development standard deviation, sentence selection and label recall', unit: 'score' },
    devSelectionLabelF1: { name: 'Development, sentence selection and label F1', unit: 'score', better: 'higher' },
    devSelectionLabelF1Sd: { name: 'Development standard deviation, sentence selection and label F1', unit: 'score' },
    devLabelP: { name: 'Development, abstract label precision', unit: 'score', better: 'higher' },
    devLabelPSd: { name: 'Development standard deviation, abstract label precision', unit: 'score' },
    devLabelR: { name: 'Development, abstract label recall', unit: 'score', better: 'higher' },
    devLabelRSd: { name: 'Development standard deviation, abstract label recall', unit: 'score' },
    devLabelF1: { name: 'Development, abstract label F1', unit: 'score', better: 'higher' },
    devLabelF1Sd: { name: 'Development standard deviation, abstract label F1', unit: 'score' },
    devLabelRationaleP: { name: 'Development, abstract label and rationale precision', unit: 'score', better: 'higher' },
    devLabelRationalePSd: { name: 'Development standard deviation, abstract label and rationale precision', unit: 'score' },
    devLabelRationaleR: { name: 'Development, abstract label and rationale recall', unit: 'score', better: 'higher' },
    devLabelRationaleRSd: { name: 'Development standard deviation, abstract label and rationale recall', unit: 'score' },
    devLabelRationaleF1: { name: 'Development, abstract label and rationale F1', unit: 'score', better: 'higher' },
    devLabelRationaleF1Sd: { name: 'Development standard deviation, abstract label and rationale F1', unit: 'score' },
  },
};
const source = publishedArxiv(config);
const supplements: { anchor: string; digest: string; columns: Record<string, [number, number]> }[] = [
  {
    anchor: 'A2.T6',
    digest: 'd2cc7668b8a27d2fd92d',
    columns: {
      bootSelectionP: [3, 0],
      bootSelectionPSd: [3, 1],
      bootSelectionR: [4, 0],
      bootSelectionRSd: [4, 1],
      bootSelectionF1: [5, 0],
      bootSelectionLabelP: [6, 0],
      bootSelectionLabelPSd: [6, 1],
      bootSelectionLabelR: [7, 0],
      bootSelectionLabelRSd: [7, 1],
      bootSelectionLabelF1: [8, 0],
    },
  },
  {
    anchor: 'A2.T6.st2',
    digest: '520098c2a3a0b93f2270',
    columns: {
      bootLabelP: [3, 0],
      bootLabelPSd: [3, 1],
      bootLabelR: [4, 0],
      bootLabelRSd: [4, 1],
      bootLabelF1: [5, 0],
      bootLabelRationaleP: [6, 0],
      bootLabelRationalePSd: [6, 1],
      bootLabelRationaleR: [7, 0],
      bootLabelRationaleRSd: [7, 1],
      bootLabelRationaleF1: [8, 0],
    },
  },
  {
    anchor: 'A2.T7',
    digest: '228a13f59e6040f8f873',
    columns: {
      devSelectionP: [3, 0],
      devSelectionPSd: [3, 1],
      devSelectionR: [4, 0],
      devSelectionRSd: [4, 1],
      devSelectionF1: [5, 0],
      devSelectionF1Sd: [5, 1],
      devSelectionLabelP: [6, 0],
      devSelectionLabelPSd: [6, 1],
      devSelectionLabelR: [7, 0],
      devSelectionLabelRSd: [7, 1],
      devSelectionLabelF1: [8, 0],
      devSelectionLabelF1Sd: [8, 1],
    },
  },
  {
    anchor: 'A2.T7.st2',
    digest: '126efdd02e1fa74ec82c',
    columns: {
      devLabelP: [3, 0],
      devLabelPSd: [3, 1],
      devLabelR: [4, 0],
      devLabelRSd: [4, 1],
      devLabelF1: [5, 0],
      devLabelF1Sd: [5, 1],
      devLabelRationaleP: [6, 0],
      devLabelRationalePSd: [6, 1],
      devLabelRationaleR: [7, 0],
      devLabelRationaleRSd: [7, 1],
      devLabelRationaleF1: [8, 0],
      devLabelRationaleF1Sd: [8, 1],
    },
  },
];
const columns: Record<string, [number, number]> = {
  selectionP: [3, 0],
  selectionR: [4, 0],
  selectionF1: [5, 0],
  selectionF1Sd: [5, 1],
  selectionLabelP: [6, 0],
  selectionLabelR: [7, 0],
  selectionLabelF1: [8, 0],
  selectionLabelF1Sd: [8, 1],
  labelP: [10, 0],
  labelR: [11, 0],
  labelF1: [12, 0],
  labelF1Sd: [12, 1],
  labelRationaleP: [13, 0],
  labelRationaleR: [14, 0],
  labelRationaleF1Sd: [15, 1],
};
const board: Leaderboard = {
  ...source,
  async fetch() {
    const tables = publishedTables(await paperHtml(source.feed));
    const block = config.blocks[0] as {
      anchor: string;
      digest: string;
      rows: number[];
      model: number;
      score: number;
      names: Record<number, string>;
      settings: Record<number, string>;
    };
    const selected = tables.filter((t) => t.anchor === block.anchor && t.digest === block.digest);
    if (selected.length !== 1) throw Error('Changed SciFact test table');
    const models: Record<number, string> = block.names;
    const settings: Record<number, string> = block.settings;
    return block.rows.map((n) => {
      const row = selected[0].rows[n];
      if (row[0] !== 'Open' || !['Zero-shot', 'VeriSci'].includes(row[1])) throw Error('Not an open pipeline');
      const read = (c: number, j: number) => {
        const values = row[c].trim().split(/\s+/);
        if (values.length !== ([5, 8, 12, 15].includes(c) ? 2 : 1) || !/^\d+[.]\d+$/.test(values[j]))
          throw Error('Bad SciFact value');
        return Number(values[j]);
      };
      const metrics = Object.fromEntries(Object.entries(columns).map(([key, [c, j]]) => [key, read(c, j)]));
      for (const sup of supplements) {
        const matches = tables.filter((t) => t.anchor === sup.anchor && t.digest === sup.digest);
        if (matches.length !== 1) throw Error('Changed SciFact supplement ' + sup.anchor);
        const data = matches[0].rows[n];
        if (!data || !row.slice(0, 3).every((v, i) => data[i] === v)) throw Error('SciFact row mismatch');
        for (const [key, [c, j]] of Object.entries(sup.columns)) {
          const pair = data[c].trim().split(/\s+/);
          if (key in metrics || pair.length !== 2 || !pair.every((v) => /^[0-9]+[.][0-9]+$/.test(v)))
            throw Error('Bad SciFact pair');
          metrics[key] = Number(pair[j]);
        }
      }
      return { model: models[n], setting: settings[n], score: read(block.score, 0), metrics };
    });
  },
};
export default board;
