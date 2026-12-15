import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'semeval-2024-task-2-nli4ct-p',
  paper: '2404.04963',
  terms: 'Results from Table 3 of arXiv:2404.04963. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives the Average Score across macro F1, faithfulness and consistency for 25 competition systems. Only macro F1 uses the unperturbed test cases. The authors sort the table by that control measure.',
  harnesses: 'system',
  stats: {
    macroF1Unperturbed: { name: 'Macro F1, unperturbed', unit: 'score', better: 'higher' },
    faithfulness: { name: 'Faithfulness', unit: 'score', better: 'higher' },
    consistency: { name: 'Consistency', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: 'af2e05fcd875b493e3d7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
      model: 5,
      score: 4,
      figureDigest: '17dcd04cec0cfe8dd439',
      harness: 0,
      settings: {
        '1': 'CoT, fine-tuned, augmentation with GPT-4, bart-large-mnli Instruction Dataset',
        '2': 'Zero-shot, fine-tuned, augmentation with Mistral-7B-Instruct-v0.2 dataset expansion',
        '3': 'Zero-shot, fine-tuned, augmentation with OpenChat v3.5, Intervention Reduction',
        '4': 'Zero-shot, no fine-tuning',
        '5': 'Discriminative, fine-tuned, augmentation with MultiNLI, FeverNLI, ANLI, LingNLI, WANLI, Back Translation',
        '6': 'Discriminative, fine-tuned',
        '7': 'Discriminative, fine-tuned',
        '8': 'Few-shot, fine-tuned, augmentation with GPT-3.5-Turbo Instruction Dataset',
        '9': 'Zero-shot, no fine-tuning',
        '10': 'Zero-shot, fine-tuned, augmentation with Meta-Inventory dataset expansion, MedNLI',
        '11': 'Zero-shot, no fine-tuning',
        '12': 'Zero-shot, fine-tuned, augmentation with GPT-3.5, GPT4 dataset expansion, and instruction tuning dataset',
        '13': 'Discriminative, fine-tuned, augmentation with GPT-3.5, TF-IDF dataset expansion',
        '14': 'Discriminative, fine-tuned',
        '15': 'few-shot, no fine-tuning',
        '16': 'Zero-shot, fine-tuned',
        '17': 'CoT, OPRO optimization, no fine-tuning',
        '18': 'Zero-shot, ToT and CoT, no fine-tuning',
        '19': 'multi-agent debating framework, no fine-tuning',
        '20': 'CoT, Few-Shot, fine-tuned',
        '21': 'Zero-shot, no fine-tuning',
        '22': 'Discriminative, fine-tuned',
        '23': 'Zero-Shot, no fine-tuning',
        '24': 'Discriminative, fine-tuned',
        '25': 'Discriminative, fine-tuned',
      },
      modelPools: { '20': ['Gemini Pro', 'mistral-7B-instruct-v0.2'], '21': ['SciFive-base', 'DeBERTa-v3-base'] },
      metrics: { macroF1Unperturbed: 1, faithfulness: 2, consistency: 3 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '09d1c60e7b2178e098dd057368e9788bea309cd5b3b343e0aadefc85a02fe32c'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 25) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
