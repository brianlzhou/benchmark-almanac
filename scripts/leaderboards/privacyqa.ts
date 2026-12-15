import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'privacyqa',
  paper: '1911.00841',
  terms: 'Results from Table 6, Table 7 of arXiv:1911.00841. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 6 reports F1 for answer sentence selection across PrivacyQA. Table 7 breaks down the two-stage BERT result by privacy practice. Category scores are percentages.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T6',
      digest: 'd32980607668615f5ae3',
      rows: [2, 3, 4],
      model: 0,
      score: 3,
      names: { '2': 'PrivacyQA Word Count', '3': 'PrivacyQA Word Count', '4': 'PrivacyQA Word Count' },
      settings: { '2': 'Top 2', '3': 'Top 3', '4': 'Top 5' },
      metrics: { precision: 1, recall: 2 },
    },
    {
      anchor: 'S4.T6',
      digest: 'd32980607668615f5ae3',
      rows: [5, 6],
      model: 0,
      score: 3,
      names: { '5': 'PrivacyQA BERT', '6': 'PrivacyQA BERT + Unanswerable' },
      metrics: { precision: 1, recall: 2 },
    },
  ],
  parts: {
    opp1: { name: 'First Party', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp2: { name: 'Third Party', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp3: { name: 'Data Security', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp4: { name: 'Data Retention', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp5: { name: 'User Access', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp6: { name: 'User Choice', group: 'OPP-115 category', unit: '%', better: 'higher' },
    opp7: { name: 'Other', group: 'OPP-115 category', unit: '%', better: 'higher' },
  },
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S4.T7',
    digest: '87287fddd484f6b9780a',
    at: {
      '4': {
        opp1: [1, 2, 100],
        opp2: [2, 2, 100],
        opp3: [3, 2, 100],
        opp4: [4, 2, 100],
        opp5: [5, 2, 100],
        opp6: [6, 2, 100],
        opp7: [7, 2, 100],
      },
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
