import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'kinetics-700',
  paper: '1907.06987',
  terms: 'Results from Table 3 of arXiv:1907.06987. The paper lists CC Zero.',
  headline:
    'Table 3 reports test top-1 accuracy for I3D with RGB center crops and no test-time augmentation. The challenge error and top-5 accuracy use the same clips.',
  stats: {
    top5: { name: 'Top-5 accuracy', unit: '%', better: 'higher' },
    error: { name: 'Challenge error', unit: '%', better: 'lower' },
    val1: { name: 'Validation top-1', unit: '%', better: 'higher' },
    val5: { name: 'Validation top-5', unit: '%', better: 'higher' },
    valError: { name: 'Validation challenge error', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '791efc74f91ba208ac5e',
      rows: [2],
      model: 0,
      score: 1,
      transpose: true,
      names: { '2': 'I3D (Kinetics-700 RGB)' },
      setting: 'Center crop, no test-time augmentation',
      metrics: { top5: 2, error: 3 },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  { anchor: 'S4.T3', digest: '791efc74f91ba208ac5e', at: { '0': { val1: [1, 1], val5: [2, 1], valError: [3, 1] } } },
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
