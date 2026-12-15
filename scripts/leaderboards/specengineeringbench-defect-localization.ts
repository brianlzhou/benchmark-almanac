import type { Leaderboard } from './types.ts';
import { specRows } from '../lib/boards/specengineeringbench.ts';
const board: Leaderboard = {
  url: 'https://tokenwave-ai.github.io/SpecEngineeringBench-Page/#results',
  feed: 'https://tokenwave-ai.github.io/SpecEngineeringBench-Page/script.js',
  terms: 'TokenWave AI and collaborators publish the fixed comparisons in Tables 3 and 5 and on the project page.',
  static: 'paper',
  headline:
    'The score is file-level recall on the localization task. The authors report precision and recall at three levels and separately count reference defects.',
  harnesses: 'system',
  stats: {
    fileLP: { name: 'Localization precision, file', unit: '%', better: 'higher' },
    functionLR: { name: 'Localization recall, function', unit: '%', better: 'higher' },
    functionLP: { name: 'Localization precision, function', unit: '%', better: 'higher' },
    hunkLR: { name: 'Localization recall, hunk', unit: '%', better: 'higher' },
    hunkLP: { name: 'Localization precision, hunk', unit: '%', better: 'higher' },
    bugOverall: { name: 'Reference defects localized, all files', unit: '%', better: 'higher' },
    bugSingle: { name: 'Reference defects localized, single-file', unit: '%', better: 'higher' },
    bugMulti: { name: 'Reference defects localized, multiple files', unit: '%', better: 'higher' },
  },
  benchmark: 'specengineeringbench-defect-localization',
  fetch: () => specRows('localization'),
};
export default board;
