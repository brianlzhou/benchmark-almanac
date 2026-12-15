import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'talk-the-walk',
  paper: '1807.03367',
  terms:
    'Results from Table 17, Table 12, Table 8 of arXiv:1807.03367. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 12 and 17 give full-task test success under the random walk protocol with perfect perception. Table 17 averages three runs. Table 8 supplies steps for the best natural-language run.',
  stats: {
    steps: { name: 'Steps', unit: 'count', better: 'lower' },
    train: { name: 'Training success', unit: '%', better: 'higher' },
    valid: { name: 'Validation success', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S11.T17',
      digest: '38d171d49806696c1bcc',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 0,
      score: 5,
      names: {
        '3': 'Talk the Walk localizer without MASC (continuous)',
        '4': 'Talk the Walk localizer without MASC (discrete)',
        '5': 'Talk the Walk localizer without MASC (continuous)',
        '6': 'Talk the Walk localizer without MASC (discrete)',
        '7': 'Talk the Walk MASC (continuous)',
        '8': 'Talk the Walk MASC (discrete)',
        '9': 'Talk the Walk localizer without MASC (continuous)',
        '10': 'Talk the Walk localizer without MASC (discrete)',
        '11': 'Talk the Walk MASC (continuous)',
        '12': 'Talk the Walk MASC (discrete)',
        '13': 'Talk the Walk localizer without MASC (continuous)',
        '14': 'Talk the Walk localizer without MASC (discrete)',
        '15': 'Talk the Walk MASC (continuous)',
        '16': 'Talk the Walk MASC (discrete)',
      },
      settings: {
        '3': 'T = 0',
        '4': 'T = 0',
        '5': 'T = 1',
        '6': 'T = 1',
        '7': 'T = 1',
        '8': 'T = 1',
        '9': 'T = 2',
        '10': 'T = 2',
        '11': 'T = 2',
        '12': 'T = 2',
        '13': 'T = 3',
        '14': 'T = 3',
        '15': 'T = 3',
        '16': 'T = 3',
      },
      trialCount: 3,
      metrics: { steps: 6, train: 3, valid: 4 },
    },
    {
      anchor: 'S9.T15',
      digest: '25ca577b528da4c14077',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 4,
      names: {
        '2': 'Talk the Walk supervised tourist + guide',
        '3': 'Talk the Walk supervised tourist + guide',
        '4': 'Talk the Walk supervised tourist + guide',
        '5': 'Talk the Walk supervised tourist + guide',
        '6': 'Talk the Walk supervised tourist + guide',
        '7': 'Talk the Walk supervised tourist + guide',
        '8': 'Talk the Walk supervised tourist + guide',
        '9': 'Talk the Walk supervised tourist + guide',
      },
      settings: {
        '2': 'Human training paths, greedy, T = 0',
        '3': 'Human training paths, greedy, T = 1',
        '4': 'Human training paths, greedy, T = 2',
        '5': 'Human training paths, greedy, T = 3',
        '6': 'Random training paths, greedy, T = 0',
        '7': 'Random training paths, greedy, T = 1',
        '8': 'Random training paths, greedy, T = 2',
        '9': 'Random training paths, greedy, T = 3',
      },
      metrics: { train: 2, valid: 3 },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  { anchor: 'S5.T8', digest: '804c77284e4257e4147c', at: { '18': { steps: [13, 4] } } },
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
