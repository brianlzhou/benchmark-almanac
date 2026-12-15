import type { Leaderboard } from './types.ts';
import { specRows } from '../lib/boards/specengineeringbench.ts';
const board: Leaderboard = {
  url: 'https://tokenwave-ai.github.io/SpecEngineeringBench-Page/#results',
  feed: 'https://tokenwave-ai.github.io/SpecEngineeringBench-Page/script.js',
  terms: 'TokenWave AI and collaborators publish the fixed comparisons in Tables 3 and 5 and on the project page.',
  static: 'paper',
  headline: 'The score is the fail-to-pass rate for generated tests. The authors rank defect localization separately.',
  harnesses: 'system',
  stats: {
    HP: { name: 'Head Pass Rate', unit: '%', better: 'higher' },
    EC: { name: 'Entry Coverage', unit: '%', better: 'higher' },
    CFG: { name: 'Change-focused Coverage', unit: '%', better: 'higher' },
    Num: { name: 'Mean submitted test cases', unit: 'count' },
  },
  benchmark: 'specengineeringbench-test-generation',
  fetch: () => specRows('tests'),
};
export default board;
