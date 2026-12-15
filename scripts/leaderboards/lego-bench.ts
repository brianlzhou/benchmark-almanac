import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'lego-bench',
  paper: '2511.03001',
  terms: 'Results from Table 4 of arXiv:2511.03001. The paper lists CC BY 4.0.',
  headline:
    'Table 4 gives holistic success on LEGO-Bench. A scene passes when it satisfies every constraint in the description. Partial success measures individual constraints. Three methods use Holodeck for the room layout.',
  parts: {
    floorLayout: { name: 'Floor layout', unit: '%', better: 'higher', group: 'Partial success' },
    materialSelection: { name: 'Material selection', unit: '%', better: 'higher', group: 'Partial success' },
    objectSelection: { name: 'Object selection', unit: '%', better: 'higher', group: 'Partial success' },
    objectPlacement: { name: 'Object placement', unit: '%', better: 'higher', group: 'Partial success' },
  },
  stats: { partial: { name: 'Average partial success', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: '4781537cbeb89314106b',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: '19cc634a5d144c78397f',
      names: { '2': 'I-Design + Holodeck', '4': 'LayoutGPT + Holodeck', '6': 'LayoutVLM + Holodeck' },
      metrics: { floorLayout: 2, materialSelection: 3, objectSelection: 4, objectPlacement: 5, partial: 6 },
    },
  ],
});
