import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'enterprise-sql-kg-benchmark',
  paper: '2311.07509',
  terms: 'Results from Table 1 of arXiv:2311.07509. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports average execution accuracy over all 43 questions. The authors ran zero-shot GPT-4 with SQL and with SPARQL over the knowledge graph in September and October 2023.',
  parts: {
    q0: { name: 'Low question and low schema complexity', group: 'Complexity' },
    q1: { name: 'High question and low schema complexity', group: 'Complexity' },
    q2: { name: 'Low question and high schema complexity', group: 'Complexity' },
    q3: { name: 'High question and high schema complexity', group: 'Complexity' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '8629bad363fab5148c4b',
      rows: [1, 2],
      model: 0,
      score: 1,
      transpose: true,
      names: { '1': 'GPT-4 (enterprise study, 2023)', '2': 'GPT-4 (enterprise study, 2023)' },
      settings: { '1': 'Zero-shot SQL without a knowledge graph', '2': 'Zero-shot SPARQL with a knowledge graph' },
      metrics: { q0: 2, q1: 3, q2: 4, q3: 5 },
    },
  ],
  stats: {
    gain0: { name: 'SPARQL gain in percentage points, all questions', unit: 'score', better: 'higher' },
    gain1: {
      name: 'SPARQL gain in percentage points, Low question and low schema complexity',
      unit: 'score',
      better: 'higher',
    },
    gain2: {
      name: 'SPARQL gain in percentage points, High question and low schema complexity',
      unit: 'score',
      better: 'higher',
    },
    gain3: {
      name: 'SPARQL gain in percentage points, Low question and high schema complexity',
      unit: 'score',
      better: 'higher',
    },
    gain4: {
      name: 'SPARQL gain in percentage points, High question and high schema complexity',
      unit: 'score',
      better: 'higher',
    },
  },
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'S5.T1',
    digest: '8629bad363fab5148c4b',
    at: { '1': { gain0: [1, 3], gain1: [2, 3], gain2: [3, 3], gain3: [4, 3], gain4: [5, 3] } },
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
