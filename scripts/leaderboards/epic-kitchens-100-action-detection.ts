import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'epic-kitchens-100-action-detection',
  paper: '2006.13256',
  terms: 'Results from Table 6 of arXiv:2006.13256. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 6 reports test action mAP averaged over temporal overlap thresholds from 0.1 to 0.5. Verb and noun results measure the same detections separately.',
  blocks: [{ anchor: 'S4.T6', digest: 'a728ab0aae88a4790c55', rows: [7], model: 1, score: 8 }],
  stats: {
    r2iou1: { name: 'Validation verb AP at 0.1', unit: '%', better: 'higher' },
    r2iou2: { name: 'Validation verb AP at 0.2', unit: '%', better: 'higher' },
    r2iou3: { name: 'Validation verb AP at 0.3', unit: '%', better: 'higher' },
    r2iou4: { name: 'Validation verb AP at 0.4', unit: '%', better: 'higher' },
    r2iou5: { name: 'Validation verb AP at 0.5', unit: '%', better: 'higher' },
    r2avg: { name: 'Validation verb mean AP', unit: '%', better: 'higher' },
    r3iou1: { name: 'Validation noun AP at 0.1', unit: '%', better: 'higher' },
    r3iou2: { name: 'Validation noun AP at 0.2', unit: '%', better: 'higher' },
    r3iou3: { name: 'Validation noun AP at 0.3', unit: '%', better: 'higher' },
    r3iou4: { name: 'Validation noun AP at 0.4', unit: '%', better: 'higher' },
    r3iou5: { name: 'Validation noun AP at 0.5', unit: '%', better: 'higher' },
    r3avg: { name: 'Validation noun mean AP', unit: '%', better: 'higher' },
    r4iou1: { name: 'Validation action AP at 0.1', unit: '%', better: 'higher' },
    r4iou2: { name: 'Validation action AP at 0.2', unit: '%', better: 'higher' },
    r4iou3: { name: 'Validation action AP at 0.3', unit: '%', better: 'higher' },
    r4iou4: { name: 'Validation action AP at 0.4', unit: '%', better: 'higher' },
    r4iou5: { name: 'Validation action AP at 0.5', unit: '%', better: 'higher' },
    r4avg: { name: 'Validation action mean AP', unit: '%', better: 'higher' },
    r5iou1: { name: 'Test verb AP at 0.1', unit: '%', better: 'higher' },
    r5iou2: { name: 'Test verb AP at 0.2', unit: '%', better: 'higher' },
    r5iou3: { name: 'Test verb AP at 0.3', unit: '%', better: 'higher' },
    r5iou4: { name: 'Test verb AP at 0.4', unit: '%', better: 'higher' },
    r5iou5: { name: 'Test verb AP at 0.5', unit: '%', better: 'higher' },
    r5avg: { name: 'Test verb mean AP', unit: '%', better: 'higher' },
    r6iou1: { name: 'Test noun AP at 0.1', unit: '%', better: 'higher' },
    r6iou2: { name: 'Test noun AP at 0.2', unit: '%', better: 'higher' },
    r6iou3: { name: 'Test noun AP at 0.3', unit: '%', better: 'higher' },
    r6iou4: { name: 'Test noun AP at 0.4', unit: '%', better: 'higher' },
    r6iou5: { name: 'Test noun AP at 0.5', unit: '%', better: 'higher' },
    r6avg: { name: 'Test noun mean AP', unit: '%', better: 'higher' },
    r7iou1: { name: 'Test action AP at 0.1', unit: '%', better: 'higher' },
    r7iou2: { name: 'Test action AP at 0.2', unit: '%', better: 'higher' },
    r7iou3: { name: 'Test action AP at 0.3', unit: '%', better: 'higher' },
    r7iou4: { name: 'Test action AP at 0.4', unit: '%', better: 'higher' },
    r7iou5: { name: 'Test action AP at 0.5', unit: '%', better: 'higher' },
  },
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S4.T6',
    digest: 'a728ab0aae88a4790c55',
    at: {
      '0': {
        r2iou1: [2, 3],
        r2iou2: [2, 4],
        r2iou3: [2, 5],
        r2iou4: [2, 6],
        r2iou5: [2, 7],
        r2avg: [2, 8],
        r3iou1: [3, 3],
        r3iou2: [3, 4],
        r3iou3: [3, 5],
        r3iou4: [3, 6],
        r3iou5: [3, 7],
        r3avg: [3, 8],
        r4iou1: [4, 3],
        r4iou2: [4, 4],
        r4iou3: [4, 5],
        r4iou4: [4, 6],
        r4iou5: [4, 7],
        r4avg: [4, 8],
        r5iou1: [5, 3],
        r5iou2: [5, 4],
        r5iou3: [5, 5],
        r5iou4: [5, 6],
        r5iou5: [5, 7],
        r5avg: [5, 8],
        r6iou1: [6, 3],
        r6iou2: [6, 4],
        r6iou3: [6, 5],
        r6iou4: [6, 6],
        r6iou5: [6, 7],
        r6avg: [6, 8],
        r7iou1: [7, 3],
        r7iou2: [7, 4],
        r7iou3: [7, 5],
        r7iou4: [7, 6],
        r7iou5: [7, 7],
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
