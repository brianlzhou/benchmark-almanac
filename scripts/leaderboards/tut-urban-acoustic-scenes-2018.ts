import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'tut-urban-acoustic-scenes-2018',
  paper: '1807.09840',
  terms: 'Results from Table 1 of arXiv:1807.09840. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 gives class-average accuracy on all 3,600 TUT Urban Acoustic Scenes 2018 evaluation segments. This is the device A dataset.',
  parts: {
    scene1: { name: 'Airport', group: 'Scene' },
    scene2: { name: 'Bus', group: 'Scene' },
    scene3: { name: 'Metro', group: 'Scene' },
    scene4: { name: 'Metro station', group: 'Scene' },
    scene5: { name: 'Park', group: 'Scene' },
    scene6: { name: 'Public square', group: 'Scene' },
    scene7: { name: 'Shopping mall', group: 'Scene' },
    scene8: { name: 'Street, pedestrian', group: 'Scene' },
    scene9: { name: 'Street, traffic', group: 'Scene' },
    scene10: { name: 'Tram', group: 'Scene' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '7e31cdb8a7243576fbbf',
      rows: [2],
      model: 0,
      score: 11,
      transpose: true,
      names: { '2': 'DCASE 2018 baseline CNN' },
      metrics: {
        scene1: 1,
        scene2: 2,
        scene3: 3,
        scene4: 4,
        scene5: 5,
        scene6: 6,
        scene7: 7,
        scene8: 8,
        scene9: 9,
        scene10: 10,
      },
    },
  ],
  stats: {
    dev1: { name: 'Development accuracy, Airport', unit: '%', better: 'higher' },
    dev2: { name: 'Development accuracy, Bus', unit: '%', better: 'higher' },
    dev3: { name: 'Development accuracy, Metro', unit: '%', better: 'higher' },
    dev4: { name: 'Development accuracy, Metro station', unit: '%', better: 'higher' },
    dev5: { name: 'Development accuracy, Park', unit: '%', better: 'higher' },
    dev6: { name: 'Development accuracy, Public square', unit: '%', better: 'higher' },
    dev7: { name: 'Development accuracy, Shopping mall', unit: '%', better: 'higher' },
    dev8: { name: 'Development accuracy, Street, pedestrian', unit: '%', better: 'higher' },
    dev9: { name: 'Development accuracy, Street, traffic', unit: '%', better: 'higher' },
    dev10: { name: 'Development accuracy, Tram', unit: '%', better: 'higher' },
    dev11: { name: 'Development class average', unit: '%', better: 'higher' },
    devSd: { name: 'Development standard deviation (percentage points)', unit: 'score' },
  },
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S5.T1',
    digest: '7e31cdb8a7243576fbbf',
    at: {
      '0': {
        dev1: [1, 1],
        dev2: [2, 1],
        dev3: [3, 1],
        dev4: [4, 1],
        dev5: [5, 1],
        dev6: [6, 1],
        dev7: [7, 1],
        dev8: [8, 1],
        dev9: [9, 1],
        dev10: [10, 1],
        dev11: [11, 1],
        devSd: [12, 1, 1, 'margin'],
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
