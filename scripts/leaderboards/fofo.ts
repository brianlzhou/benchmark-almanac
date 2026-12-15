import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'fofo',
  paper: '2402.18667',
  terms: 'Results from Table 4 of arXiv:2402.18667. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports format accuracy on FoFo with GPT-4 as judge. The authors set sampling temperature to 0.7 and allow 5,120 new tokens.',
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '99dab73dbe8b96deeec7',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13],
      model: 1,
      score: 2,
      figureDigest: 'e67332301d1e12dd75ff',
      names: {
        '2': 'vicuna-13b-v1.3',
        '3': 'WizardLM-13B-V1.1',
        '4': 'vicuna-13b-v1.5-16k',
        '5': 'openchat_v3.2_super',
        '6': 'Llama-2-7b-chat-hf',
        '7': 'Mistral-7B-Instruct-v0.1',
        '8': 'Llama-2-13b-chat-hf',
        '9': 'WizardLM-13B-V1.2',
        '10': 'zephyr-7b-beta',
        '12': 'Gemini Pro (Vertex AI, snapshot unspecified)',
        '13': 'text-bison-32k',
      },
      weightRows: {
        '2': true,
        '3': true,
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '12': false,
        '13': false,
      },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'fe606b87516985f07c05be021fc03d17a539910245d49c082b521f64c9448979'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 11) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
