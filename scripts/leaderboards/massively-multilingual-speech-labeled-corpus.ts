import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'massively-multilingual-speech-labeled-corpus',
  paper: '2305.13516',
  terms: 'Results from Table 6 of arXiv:2305.13516. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 6 reports mean character error rate (CER) over the 1,107 MMS-lab test languages. The multi-domain recognizer supports 1,162 languages.',
  parts: {
    cer1: { name: 'Asia', group: 'Region' },
    cer2: { name: 'South America', group: 'Region' },
    cer3: { name: 'North America', group: 'Region' },
    cer4: { name: 'Europe', group: 'Region' },
    cer5: { name: 'Africa', group: 'Region' },
    cer6: { name: 'Pacific', group: 'Region' },
  },
  stats: {
    cer1Ci95: { name: 'Asia CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer2Ci95: { name: 'South America CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer3Ci95: { name: 'North America CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer4Ci95: { name: 'Europe CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer5Ci95: { name: 'Africa CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer6Ci95: { name: 'Pacific CER, 95% confidence margin (percentage points)', unit: 'score' },
    cer7Ci95: { name: 'All regions CER, 95% confidence margin (percentage points)', unit: 'score' },
    languages1: { name: 'Asia language count', unit: 'count' },
    under1: { name: 'Asia languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share1: { name: 'Asia share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages2: { name: 'South America language count', unit: 'count' },
    under2: { name: 'South America languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share2: { name: 'South America share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages3: { name: 'North America language count', unit: 'count' },
    under3: { name: 'North America languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share3: { name: 'North America share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages4: { name: 'Europe language count', unit: 'count' },
    under4: { name: 'Europe languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share4: { name: 'Europe share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages5: { name: 'Africa language count', unit: 'count' },
    under5: { name: 'Africa languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share5: { name: 'Africa share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages6: { name: 'Pacific language count', unit: 'count' },
    under6: { name: 'Pacific languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share6: { name: 'Pacific share at CER ≤ 5%', unit: '%', better: 'higher' },
    languages7: { name: 'All regions language count', unit: 'count' },
    under7: { name: 'All regions languages at CER ≤ 5%', unit: 'count', better: 'higher' },
    share7: { name: 'All regions share at CER ≤ 5%', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T6',
      digest: '75b169d4ce53e45af810',
      rows: [2],
      model: 0,
      score: 7,
      transpose: true,
      names: { '2': 'MMS multi-domain ASR (1,162 languages)' },
      metrics: {
        cer1: 1,
        cer2: 2,
        cer3: 3,
        cer4: 4,
        cer5: 5,
        cer6: 6,
        cer1Ci95: [1, 1, 'std'],
        cer2Ci95: [2, 1, 'std'],
        cer3Ci95: [3, 1, 'std'],
        cer4Ci95: [4, 1, 'std'],
        cer5Ci95: [5, 1, 'std'],
        cer6Ci95: [6, 1, 'std'],
        cer7Ci95: [7, 1, 'std'],
      },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S5.T6',
    digest: '75b169d4ce53e45af810',
    at: {
      '0': {
        languages1: [1, 1],
        under1: [1, 3],
        share1: [1, 4],
        languages2: [2, 1],
        under2: [2, 3],
        share2: [2, 4],
        languages3: [3, 1],
        under3: [3, 3],
        share3: [3, 4],
        languages4: [4, 1],
        under4: [4, 3],
        share4: [4, 4],
        languages5: [5, 1],
        under5: [5, 3],
        share5: [5, 4],
        languages6: [6, 1],
        under6: [6, 3],
        share6: [6, 4],
        languages7: [7, 1],
        under7: [7, 3],
        share7: [7, 4],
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
