import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 4 alone evaluates AnnealBench. The other suites evaluate pose,
// trajectory or speed on different clips. Table A1 defines the eight weights.
export default publishedArxiv({
  benchmark: 'annealbench',
  paper: '2612.24835',
  terms: 'The authors report action language results in Table 4 on arXiv.',
  headline: 'The total covers 49 clips. MiniMax-M3 checks the hand descriptions against the video. Table 4 reports the total out of 100 and eight scores from 0 to 1.',
  parts: {
    lock: { name: 'Avoiding stale labels', group: 'Timing', note: 'Weight 25%.', unit: 'score' },
    marked: { name: 'Marked transitions', group: 'Timing', note: 'Weight 15%.', unit: 'score' },
    missed: { name: 'Detection of missing transitions', group: 'Timing', note: 'Weight 10%.', unit: 'score' },
    coverage: { name: 'Coverage', group: 'Grounding', note: 'Weight 15%.', unit: 'score' },
    state: { name: 'State consistency', group: 'Grounding', note: 'Weight 15%.', unit: 'score' },
    specificity: { name: 'Description specificity', group: 'Grounding', note: 'Weight 12%.', unit: 'score' },
    entities: { name: 'Entity grounding', group: 'Grounding', note: 'Weight 5%.', unit: 'score' },
    structure: { name: 'Structural validity', group: 'Syntax', note: 'Weight 3%.', unit: 'score' },
  },
  blocks: [{
    anchor: 'S4.T4', digest: '3b74874e23f14d9ba2c8', figureDigest: '5d48c7cce525a9f17daa',
    rows: [2, 3, 4], model: 0, score: 1,
    names: { 2: 'GPT-6.3 Astra', 3: 'Anneal', 4: 'Cosmos 3 Base' },
    settings: { 2: 'API, 32 frames at 2 fps', 3: 'Native video at 6 fps', 4: 'Zero-shot' },
    metrics: { lock: 2, marked: 3, missed: 4, coverage: 5, state: 6, specificity: 7, entities: 8, structure: 9 },
  }],
});
