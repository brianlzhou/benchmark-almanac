import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'cochlscene',
  paper: '2211.02289',
  terms: 'Results from Table 3 of arXiv:2211.02289. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 gives the average test F-score across 13 scenes. The baseline adapts the DCASE 2022 network to ten-second recordings. All values are percentages.',
  parts: {
    scene1: { name: 'Bus', group: 'Scene' },
    scene2: { name: 'Cafe', group: 'Scene' },
    scene3: { name: 'Car', group: 'Scene' },
    scene4: { name: 'CrowdedIndoor', group: 'Scene' },
    scene5: { name: 'Elevator', group: 'Scene' },
    scene6: { name: 'Kitchen', group: 'Scene' },
    scene7: { name: 'Park', group: 'Scene' },
    scene8: { name: 'ResidentialArea', group: 'Scene' },
    scene9: { name: 'Restaurant', group: 'Scene' },
    scene10: { name: 'Restroom', group: 'Scene' },
    scene11: { name: 'Street', group: 'Scene' },
    scene12: { name: 'Subway', group: 'Scene' },
    scene13: { name: 'SubwayStation', group: 'Scene' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '7bd69ce62700a7ac9e35',
      rows: [3],
      model: 0,
      score: [14, 100],
      transpose: true,
      names: { '3': 'CochlScene baseline CNN' },
      metrics: {
        scene1: [1, 100],
        scene2: [2, 100],
        scene3: [3, 100],
        scene4: [4, 100],
        scene5: [5, 100],
        scene6: [6, 100],
        scene7: [7, 100],
        scene8: [8, 100],
        scene9: [9, 100],
        scene10: [10, 100],
        scene11: [11, 100],
        scene12: [12, 100],
        scene13: [13, 100],
      },
    },
  ],
  stats: {
    class1Precision: { name: 'Bus precision', unit: '%', better: 'higher' },
    class1Recall: { name: 'Bus recall', unit: '%', better: 'higher' },
    class2Precision: { name: 'Cafe precision', unit: '%', better: 'higher' },
    class2Recall: { name: 'Cafe recall', unit: '%', better: 'higher' },
    class3Precision: { name: 'Car precision', unit: '%', better: 'higher' },
    class3Recall: { name: 'Car recall', unit: '%', better: 'higher' },
    class4Precision: { name: 'CrowdedIndoor precision', unit: '%', better: 'higher' },
    class4Recall: { name: 'CrowdedIndoor recall', unit: '%', better: 'higher' },
    class5Precision: { name: 'Elevator precision', unit: '%', better: 'higher' },
    class5Recall: { name: 'Elevator recall', unit: '%', better: 'higher' },
    class6Precision: { name: 'Kitchen precision', unit: '%', better: 'higher' },
    class6Recall: { name: 'Kitchen recall', unit: '%', better: 'higher' },
    class7Precision: { name: 'Park precision', unit: '%', better: 'higher' },
    class7Recall: { name: 'Park recall', unit: '%', better: 'higher' },
    class8Precision: { name: 'ResidentialArea precision', unit: '%', better: 'higher' },
    class8Recall: { name: 'ResidentialArea recall', unit: '%', better: 'higher' },
    class9Precision: { name: 'Restaurant precision', unit: '%', better: 'higher' },
    class9Recall: { name: 'Restaurant recall', unit: '%', better: 'higher' },
    class10Precision: { name: 'Restroom precision', unit: '%', better: 'higher' },
    class10Recall: { name: 'Restroom recall', unit: '%', better: 'higher' },
    class11Precision: { name: 'Street precision', unit: '%', better: 'higher' },
    class11Recall: { name: 'Street recall', unit: '%', better: 'higher' },
    class12Precision: { name: 'Subway precision', unit: '%', better: 'higher' },
    class12Recall: { name: 'Subway recall', unit: '%', better: 'higher' },
    class13Precision: { name: 'SubwayStation precision', unit: '%', better: 'higher' },
    class13Recall: { name: 'SubwayStation recall', unit: '%', better: 'higher' },
    class14Precision: { name: 'Average precision', unit: '%', better: 'higher' },
    class14Recall: { name: 'Average recall', unit: '%', better: 'higher' },
  },
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S4.T3',
    digest: '7bd69ce62700a7ac9e35',
    at: {
      '0': {
        class1Precision: [1, 1, 100],
        class1Recall: [1, 2, 100],
        class2Precision: [2, 1, 100],
        class2Recall: [2, 2, 100],
        class3Precision: [3, 1, 100],
        class3Recall: [3, 2, 100],
        class4Precision: [4, 1, 100],
        class4Recall: [4, 2, 100],
        class5Precision: [5, 1, 100],
        class5Recall: [5, 2, 100],
        class6Precision: [6, 1, 100],
        class6Recall: [6, 2, 100],
        class7Precision: [7, 1, 100],
        class7Recall: [7, 2, 100],
        class8Precision: [8, 1, 100],
        class8Recall: [8, 2, 100],
        class9Precision: [9, 1, 100],
        class9Recall: [9, 2, 100],
        class10Precision: [10, 1, 100],
        class10Recall: [10, 2, 100],
        class11Precision: [11, 1, 100],
        class11Recall: [11, 2, 100],
        class12Precision: [12, 1, 100],
        class12Recall: [12, 2, 100],
        class13Precision: [13, 1, 100],
        class13Recall: [13, 2, 100],
        class14Precision: [14, 1, 100],
        class14Recall: [14, 2, 100],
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

    for (const row of rows) {
      row.score = tenths(row.score);
      if (row.metrics) for (const [key, value] of Object.entries(row.metrics)) row.metrics[key] = tenths(value);
    }
    return rows;
  },
};
export default board;

// The source fractions have at most three decimal places. Restore their
// display precision after multiplying by 100 and reject any extra digits.
function tenths(value: number): number {
  const result = Number(value.toFixed(1));
  if (!Number.isFinite(value) || Math.abs(result - value) > 1e-11) throw Error('Unexpected percentage precision');
  return result;
}
