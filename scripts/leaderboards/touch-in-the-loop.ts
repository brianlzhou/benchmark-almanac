import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// The final row is a second TouchCompass training recipe. The other
// experiments change conditions or cover only some of the eight tasks.
export default publishedArxiv({
  benchmark: 'touch-in-the-loop',
  paper: '2612.13532',
  terms: 'The authors publish the eight-task comparison in Table 2 on arXiv.',
  headline: 'Table 2 gives each task equal weight across 20 trials per task. Five tasks use success rates. Three use partial credit on a 100-point scale.',
  parts: {
    gear: { name: 'Gear assembly', unit: '%', group: 'Success rate' },
    cucumber: { name: 'Cucumber peeling', group: 'Progress' },
    vase: { name: 'Vase wiping', group: 'Progress' },
    fruit: { name: 'Fruit grasping', unit: '%', group: 'Success rate' },
    usb: { name: 'USB insertion', unit: '%', group: 'Success rate' },
    brush: { name: 'Brush writing', group: 'Progress' },
    bottle: { name: 'Bottle uprighting', unit: '%', group: 'Success rate' },
    snap: { name: 'Snap-fit assembly', unit: '%', group: 'Success rate' },
  },
  blocks: [{
    anchor: 'S4.T2', digest: 'd857eb324e7f2eba7cd7', figureDigest: '1e7a6134d3306b681bc6',
    rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], model: 0, score: 9, trialCount: 20,
    names: { 1: 'π0.5', 2: 'π0.5 + tactile', 8: 'N₀-TWAM', 9: 'TouchCompass', 10: 'TouchCompass' },
    settings: { 9: 'Standard training', 10: 'Additional TouchAtlas pretraining' },
    metrics: { gear: 1, cucumber: 2, vase: 3, fruit: 4, usb: 5, brush: 6, bottle: 7, snap: 8 },
  }],
});
