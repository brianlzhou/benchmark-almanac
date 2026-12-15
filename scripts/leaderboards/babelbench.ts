// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'babelbench',
  paper: '2410.00773',
  terms: 'Results from Table 3 of arXiv:2410.00773. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives accuracy on 247 problems. ChatGPT 4 is the commercial system evaluated in May 2024. Twelve models used the authors’ framework. Modality slices overlap and difficulty levels are separate.',
  harnesses: 'system',
  parts: {
    withImage: { name: 'With image', unit: '%', better: 'higher', group: 'Images' },
    withoutImage: { name: 'Without image', unit: '%', better: 'higher', group: 'Images' },
    withTable: { name: 'With table', unit: '%', better: 'higher', group: 'Tables' },
    withoutTable: { name: 'Without table', unit: '%', better: 'higher', group: 'Tables' },
    bothImagesAndTables: { name: 'Both images and tables', unit: '%', better: 'higher' },
    easy: { name: 'Easy', unit: '%', better: 'higher', group: 'Difficulty' },
    oK: { name: 'OK', unit: '%', better: 'higher', group: 'Difficulty' },
    hard: { name: 'Hard', unit: '%', better: 'higher', group: 'Difficulty' },
  },
  blocks: [
    {
      anchor: 'S3.T3',
      digest: 'e8f5ffec4d60af28c705',
      rows: [2],
      model: 1,
      score: 2,
      figureDigest: '6ce098bcf380602a713e',
      names: { '2': 'ChatGPT 4 (commercial system)' },
      harness: 'ChatGPT',
      metrics: {
        withImage: 3,
        withoutImage: 4,
        withTable: 5,
        withoutTable: 6,
        bothImagesAndTables: 7,
        easy: 8,
        oK: 9,
        hard: 10,
      },
    },
    {
      anchor: 'S3.T3',
      digest: 'e8f5ffec4d60af28c705',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 1,
      score: 2,
      figureDigest: '6ce098bcf380602a713e',
      names: {
        '8': 'Gemini 1.5 Pro (snapshot unspecified)',
        '12': 'InternXComposer2 (size unspecified)',
        '13': 'InternVL (version unspecified)',
        '14': 'LLaVA (version unspecified)',
      },
      weightRows: {
        '3': false,
        '4': false,
        '5': false,
        '6': false,
        '7': false,
        '8': false,
        '9': false,
        '10': false,
        '11': false,
        '12': true,
        '13': true,
        '14': true,
      },
      metrics: {
        withImage: 3,
        withoutImage: 4,
        withTable: 5,
        withoutTable: 6,
        bothImagesAndTables: 7,
        easy: 8,
        oK: 9,
        hard: 10,
      },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S3.I1.i1.p1.1': 'd2f99b8fd22bca892ef6', 'S3.I1.i2.p1.1': '32f6f46a32f189f182e0' };
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
