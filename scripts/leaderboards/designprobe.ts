import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'designprobe',
  paper: '2404.14801',
  terms: 'Results from Table 2, Table 3 of arXiv:2404.14801. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 gives average performance across the eight DesignProbe tasks. The authors average over four answer positions. Table 3 varies the prompt for style alone.',
  aliases: {
    'InstructBLIP (Vicuna v1.1 13B)': 'instructblip-vicuna-13b',
    'GPT-4 Vision': 'gpt-4v',
    'Gemini Pro Vision': 'gemini-1-0-pro-vision',
  },
  parts: {
    recognitioncolor: { name: 'Color', unit: '%', better: 'higher', group: 'Recognition' },
    recognitionfont: { name: 'Font', unit: '%', better: 'higher', group: 'Recognition' },
    recognitionlayout: { name: 'Layout', unit: '%', better: 'higher', group: 'Recognition' },
    understandingcolor: { name: 'Color', unit: '%', better: 'higher', group: 'Understanding' },
    understandingfont: { name: 'Font', unit: '%', better: 'higher', group: 'Understanding' },
    understandinglayout: { name: 'Layout', unit: '%', better: 'higher', group: 'Understanding' },
    style: { name: 'Style', unit: '%', better: 'higher', group: 'Overall design' },
    metaphor: { name: 'Metaphor', unit: '%', better: 'higher', group: 'Overall design' },
  },
  stats: {
    styleWithLLaMA2Revision: { name: 'Style with LLaMA2 revision', unit: '%', better: 'higher' },
    styleWithVicunaRevision: { name: 'Style with Vicuna revision', unit: '%', better: 'higher' },
    styleWithGPT4Revision: { name: 'Style with GPT-4 revision', unit: '%', better: 'higher' },
    styleWithGeminiRevision: { name: 'Style with Gemini revision', unit: '%', better: 'higher' },
    styleStandardDeviation: { name: 'Style standard deviation', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'bdade1ed14e4a4e3b637',
      rows: [4, 5, 7, 8],
      model: 0,
      score: 9,
      figureDigest: '7f8d2d7402378ed1c5d2',
      names: {
        '4': 'InstructBLIP (Vicuna v1.1 13B)',
        '5': 'MiniGPT-4 (version unclear in DesignProbe)',
        '7': 'LLaMA-Adapter v2 (LLaMA 7B)',
        '8': 'BLIP-2 (FLAN-T5-XXL)',
      },
      metrics: {
        recognitioncolor: 1,
        recognitionfont: 2,
        recognitionlayout: 3,
        understandingcolor: 4,
        understandingfont: 5,
        understandinglayout: 6,
        style: 7,
        metaphor: 8,
      },
    },
    {
      anchor: 'S3.T2',
      digest: 'bdade1ed14e4a4e3b637',
      rows: [6, 9, 10, 11, 12],
      model: 0,
      score: 9,
      figureDigest: '7f8d2d7402378ed1c5d2',
      names: {
        '6': 'Otter-image-MPT7B',
        '9': 'mplug-owl2-llama2-7b',
        '10': 'LLaVA v1.5 13B',
        '11': 'Gemini Pro Vision',
        '12': 'GPT-4 Vision',
      },
      metrics: {
        recognitioncolor: 1,
        recognitionfont: 2,
        recognitionlayout: 3,
        understandingcolor: 4,
        understandingfont: 5,
        understandinglayout: 6,
        style: 7,
        metaphor: 8,
      },
      supplements: [
        {
          anchor: 'S3.T3',
          digest: '273be634b7d25fe99f17',
          rows: [1, 2, 3, 5, 4],
          model: 0,
          metrics: {
            styleWithLLaMA2Revision: 3,
            styleWithVicunaRevision: 4,
            styleWithGPT4Revision: 5,
            styleWithGeminiRevision: 6,
            styleStandardDeviation: 7,
          },
          transpose: false,
          labels: {
            Otter: 'Otter',
            'mPLUG-Owl2': 'mPLUG-OWL2',
            'LLaVA v1.5': 'LLaVA',
            'Gemini Pro Vision': 'Gemini Pro Vision',
            'GPT-4 vision': 'GPT-4 Vision',
          },
          figureDigest: '60084da0f53eee5be95b',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '6b31ad5ffc70eb38838545fbd17c0508cd28136b82fd7a91adebd25e88d255a7'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 9) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
