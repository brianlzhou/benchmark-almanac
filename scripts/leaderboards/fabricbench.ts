import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'fabricbench',
  paper: '2611.31577',
  terms: 'Results from Table 3 of arXiv:2611.31577. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports average success across six simulation tasks on the standard distributions. Each policy trained on 200 demonstrations per task. The authors evaluated 50 trials per task.',
  parts: {
    liftSilk: { name: 'Lift silk' },
    flattenSilk: { name: 'Flatten silk' },
    flattenTShirt: { name: 'Flatten T-shirt' },
    carryBag: { name: 'Carry bag' },
    packSnack: { name: 'Pack snack' },
    foldTShirt: { name: 'Fold T-shirt' },
  },
  stats: {
    liftSilkQuality: { name: 'Lift silk partial credit', unit: 'score', better: 'higher' },
    flattenSilkQuality: { name: 'Flatten silk partial credit', unit: 'score', better: 'higher' },
    flattenTShirtQuality: { name: 'Flatten T-shirt partial credit', unit: 'score', better: 'higher' },
    carryBagQuality: { name: 'Carry bag partial credit', unit: 'score', better: 'higher' },
    packSnackQuality: { name: 'Pack snack partial credit', unit: 'score', better: 'higher' },
    foldTShirtQuality: { name: 'Fold T-shirt partial credit', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '7d5c216e66d98db9d0e6',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 7,
      figureDigest: 'e1ff7b6917ae8d870c9d',
      names: {
        '1': 'π 0.5 (FabricBench trained)',
        '2': 'LingBot-VA (FabricBench trained)',
        '3': 'Fast-WAM (FabricBench trained)',
        '4': 'GR00T (FabricBench trained)',
        '5': 'ACT (FabricBench trained)',
        '6': 'DP (FabricBench trained)',
      },
      metrics: {
        liftSilk: 1,
        flattenSilk: 2,
        flattenTShirt: 3,
        carryBag: 4,
        packSnack: 5,
        foldTShirt: 6,
        liftSilkQuality: [1, 1, 'parentheses'],
        flattenSilkQuality: [2, 1, 'parentheses'],
        flattenTShirtQuality: [3, 1, 'parentheses'],
        carryBagQuality: [4, 1, 'parentheses'],
        packSnackQuality: [5, 1, 'parentheses'],
        foldTShirtQuality: [6, 1, 'parentheses'],
      },
    },
  ],
});
