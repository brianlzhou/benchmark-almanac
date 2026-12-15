import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'scanreason',
  paper: '2407.01525',
  terms: 'Results from Table 3, Table 4 of arXiv:2407.01525. The paper lists CC BY 4.0.',
  headline:
    'Tables 3 and 4(a) report overall 3D grounding accuracy at an IoU threshold of 0.25. The authors also test two additional 3D-LLM training settings.',
  parts: {
    spatial: { name: 'Spatial', unit: '%', better: 'higher', group: 'Reasoning type' },
    functional: { name: 'Functional', unit: '%', better: 'higher', group: 'Reasoning type' },
    logical: { name: 'Logical', unit: '%', better: 'higher', group: 'Reasoning type' },
    emotional: { name: 'Emotional', unit: '%', better: 'higher', group: 'Reasoning type' },
    safety: { name: 'Safety', unit: '%', better: 'higher', group: 'Reasoning type' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '941cff61ca245bf6ee36',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 7,
      figureDigest: '78b627e893ae90e6af38',
      names: { '4': 'ReGround3D' },
      settings: {
        '1': 'InternLM2-7B',
        '2': 'FlanT5 XL 3B, visual grounding',
        '3': 'Vicuna-7B',
        '4': 'FlanT5 XL 3B, no ScanReason training',
        '5': 'FlanT5 XL 3B, full training with ScanReason',
        '6': 'FlanT5 XL 3B, Chain-of-Grounding',
      },
      metrics: { spatial: 2, functional: 3, logical: 4, emotional: 5, safety: 6 },
    },
    {
      anchor: 'S5.T4',
      digest: '6910efcee7da5e3c7ff6',
      rows: [2, 3],
      model: 0,
      score: 1,
      figureDigest: 'a46afa31ef8cd3a0a6d7',
      settings: { '2': 'Full reformulated data', '3': 'Full reformulated data with ScanReason' },
    },
  ],
});
