import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'reason2drive',
  paper: '2312.03661',
  terms: 'Results from Table 3 of arXiv:2312.03661. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports ADRScore for all tasks on the held-out 30% of Reason2Drive. The authors use five frames per example. ADRScore-S adds spatial matching. Caption metrics use the source scale.',
  stats: {
    adrSpatial: { name: 'ADRScore-S', unit: 'score', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE', unit: 'score', better: 'higher' },
    cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'b490b2194fee60ac2b54',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 2,
      figureDigest: '0986d012526f198cb901',
      names: {
        '2': 'Blip-2 (OPT-2.7B)',
        '3': 'Blip-2 (FlanT5-XL)',
        '4': 'InstructBLIP (FlanT5-XL)',
        '5': 'InstructBLIP (Vicuna-7B)',
        '6': 'MiniGPT-4 (Vicuna-7B)',
        '7': 'Reason2Drive authors’ model (FlanT5-XL)',
        '8': 'Reason2Drive authors’ model (Vicuna-7B)',
      },
      setting: 'Fine-tuned on Reason2Drive',
      metrics: { adrSpatial: 3, bleu4: 4, meteor: 5, rouge: 6, cider: 7 },
    },
  ],
});
