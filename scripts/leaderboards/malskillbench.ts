import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'malskillbench',
  paper: '2606.07131',
  terms: 'Results from Tables 3, 5, 6 and 7 of arXiv:2606.07131. The paper lists CC Zero.',
  headline:
    'Tables 5 and 7 report detection F1 across 3,944 malicious and 4,000 benign skills. Table 6 covers four behavior categories in the wild subset only.',
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    falsePositives: { name: 'False positives', unit: 'count', better: 'lower' },
    falseNegatives: { name: 'False negatives', unit: 'count', better: 'lower' },
    wildB1Recall: { name: 'Wild B1 recall', unit: '%', better: 'higher' },
    wildB2Recall: { name: 'Wild B2 recall', unit: '%', better: 'higher' },
    wildB4Recall: { name: 'Wild B4 recall', unit: '%', better: 'higher' },
    wildB9Recall: { name: 'Wild B9 recall', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T5',
      digest: 'c8eb0eb6dd016eb4c10e',
      rows: [2, 3, 4, 5, 8, 9, 10, 11],
      model: 0,
      score: 4,
      figureDigest: '63384008fc39437d6329',
      metrics: { accuracy: 1, precision: 2, recall: 3, falsePositives: 5, falseNegatives: 6 },
    },
    {
      anchor: 'S4.T5',
      digest: 'c8eb0eb6dd016eb4c10e',
      rows: [13, 6, 12, 7],
      model: 0,
      score: 4,
      figureDigest: '63384008fc39437d6329',
      metrics: { accuracy: 1, precision: 2, recall: 3, falsePositives: 5, falseNegatives: 6 },
      supplements: [
        {
          anchor: 'S4.T6',
          digest: '6996421612626346bebf',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: { wildB1Recall: 1, wildB2Recall: 2, wildB4Recall: 3, wildB9Recall: 4 },
          figureDigest: '0dd98e88052a90f9f369',
        },
      ],
    },
    {
      anchor: 'S4.T7',
      digest: 'bfeaed94d5394c2028d8',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 1,
      score: 5,
      figureDigest: '7a448b7630a0d1a9d088',
      names: { '7': 'Llama Guard 3 (variant unspecified)', '9': 'Prompt Guard 2 (variant unspecified)' },
      setting: 0,
      metrics: { accuracy: 2, precision: 3, recall: 4, falsePositives: 6, falseNegatives: 7 },
    },
  ],
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const authors = reviewed('S4.T3', 'da7a885c590c62e208dc', 'f72398aa92cb9e6a7fe2');
    const first = reviewed('S4.T5', 'c8eb0eb6dd016eb4c10e', '63384008fc39437d6329');
    const second = reviewed('S4.T7', 'bfeaed94d5394c2028d8', '7a448b7630a0d1a9d088');

    // The Author column is the source attribution. Bibliographic citations are not a substitute.
    // Table 3 names only the MalGuard and SAP families, not the particular Table 7 variants.
    const creators = new Map<string, string>();
    for (const [, tool, author] of authors.slice(1)) {
      if (!tool || !author || creators.has(tool)) throw new Error('Missing or repeated tool author');
      creators.set(tool, author);
    }
    let index = 0;
    for (const block of config.blocks) {
      const table = block.anchor === 'S4.T5' ? first : second;
      for (const y of block.rows) {
        const row = result[index++],
          label = table[y][block.model];
        if (label === 'MalGuard-MLP' || label === 'SAP-DT') continue;
        const author = creators.get(label === 'VirusTotal' ? 'Virustotal' : label);
        if (!author || row.agentOrg !== undefined) throw new Error('Unpaired Table 3 author ' + label);
        row.agentOrg = author;
      }
    }

    return result;
  },
};
export default board;
