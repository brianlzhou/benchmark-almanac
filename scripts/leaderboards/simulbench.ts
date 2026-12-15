// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'simulbench',
  paper: '2409.07641',
  terms: 'Results from Table 4 of arXiv:2409.07641. The paper lists CC BY 4.0.',
  headline:
    'Table 4 gives the GPT-4 judge score over all simulation scripts on a scale from 1 to 10. The table also breaks down script type, state handling and the hard subset.',
  parts: {
    lastOnly: { name: 'Last only', unit: 'score', better: 'higher', group: 'Script type' },
    firstChange: { name: 'First change', unit: 'score', better: 'higher', group: 'Script type' },
    subsequentChange: { name: 'Subsequent change', unit: 'score', better: 'higher', group: 'Script type' },
    stateless: { name: 'Stateless', unit: 'score', better: 'higher', group: 'Simulation type' },
    stateful: { name: 'Stateful', unit: 'score', better: 'higher', group: 'Simulation type' },
    hard: { name: 'Hard', unit: 'score', better: 'higher', group: 'Difficulty' },
  },
  blocks: [
    {
      anchor: 'A1.T4',
      digest: 'f30001bcd0440d91b764',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 7,
      figureDigest: '66740ac201388663d791',
      names: { '2': 'gpt-4-0125-turbo (as listed)', '3': 'gpt-4o-2024-05-13', '10': 'Mistral-7B-Instruct-v0.3' },
      weightRows: {
        '2': false,
        '3': false,
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
      },
      metrics: { lastOnly: 1, firstChange: 2, subsequentChange: 3, stateless: 4, stateful: 5, hard: 6 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = {
  'S3.SS1.p2.1': 'bbe86ca3a18ef27ee9cb',
  'S3.SS1.p3.1': '85f16a2821f83ae0af62',
  'S3.SS1.p4.1': '8d462a3261e48a3930c3',
  'S3.SS1.p5.1': '4416f95adc59a9b34a70',
};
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
