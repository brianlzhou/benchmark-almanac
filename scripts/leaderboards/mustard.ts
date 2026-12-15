import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'mustard',
  paper: '1906.01815',
  terms:
    'Results from Table 2, Table 3, Table 4 of arXiv:1906.01815. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the class-weighted F-score over five stratified folds. Table 4 adds context and speaker variants. The speaker-independent test uses Friends alone.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    friendsP: { name: 'Friends holdout precision', unit: '%', better: 'higher' },
    friendsR: { name: 'Friends holdout recall', unit: '%', better: 'higher' },
    friendsF: { name: 'Friends holdout F-score', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '0a04bcf4ca1f026e1cdd',
      rows: [3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 4,
      names: {
        '3': 'MUStARD RBF SVM',
        '4': 'MUStARD RBF SVM',
        '5': 'MUStARD RBF SVM',
        '6': 'MUStARD RBF SVM',
        '7': 'MUStARD RBF SVM',
        '8': 'MUStARD RBF SVM',
        '9': 'MUStARD RBF SVM',
      },
      settings: {
        '3': 'Text',
        '4': 'Audio',
        '5': 'Video',
        '6': 'Text + Audio',
        '7': 'Text + Video',
        '8': 'Audio + Video',
        '9': 'Text + Audio + Video',
      },
      metrics: { precision: 2, recall: 3 },
      supplements: [
        {
          anchor: 'S5.T3',
          digest: '8815ef2188e1777fd514',
          rows: [3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { friendsP: 2, friendsR: 3, friendsF: 4 },
        },
      ],
    },
    {
      anchor: 'S6.T4',
      digest: '9c75563fd8cb7aac0cb1',
      rows: [2, 3, 5, 6],
      model: 0,
      score: 4,
      names: { '2': 'MUStARD RBF SVM', '3': 'MUStARD RBF SVM', '5': 'MUStARD RBF SVM', '6': 'MUStARD RBF SVM' },
      settings: {
        '2': 'Text + context',
        '3': 'Text + speaker',
        '5': 'Text + Video + context',
        '6': 'Text + Video + speaker',
      },
      metrics: { precision: 2, recall: 3 },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S6.T4',
    digest: '9c75563fd8cb7aac0cb1',
    at: {
      '7': { friendsP: [8, 2], friendsR: [8, 3], friendsF: [8, 4] },
      '8': { friendsP: [9, 2], friendsR: [9, 3], friendsF: [9, 4] },
    },
  },
];
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    for (const { anchor, digest, at } of joins) {
      const hits = tables.filter((t) => t.anchor === anchor && t.digest === digest);
      if (hits.length !== 1) throw Error('Changed additional paper table ' + anchor);
      for (const [index, metrics] of Object.entries(at)) {
        const row = rows[Number(index)];
        if (!row) throw Error('Missing target row ' + index);
        for (const [key, [r, c, scale = 1, detail]] of Object.entries(metrics)) {
          let raw: string | undefined = hits[0].rows[r]?.[c]
            ?.trim()
            .replace(/[%*†‡]$/, '')
            .trim();
          if (detail === 'margin') raw = raw?.match(/^[(] *± *([0-9]+[.][0-9]+) *[)]$/)?.[1];
          if (raw && /^[0-9]{1,3}(?: *, *[0-9]{3})+$/.test(raw)) raw = raw.replace(/ *, */g, '');
          if (!raw || !/^[-+]?(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)$/.test(raw) || key in (row.metrics ?? {}))
            throw Error('Ambiguous ' + key + ' in ' + anchor);
          (row.metrics ??= {})[key] = Number(raw) * scale;
        }
      }
    }
    return rows;
  },
};
export default board;
