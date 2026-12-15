// Models locate interface elements from instructions. The score is the published overall grounding accuracy.
// Score: Final Avg accuracy (%).
import type { Leaderboard } from './types.ts';
import { sourceBoard, trackRows } from '../lib/boards/ui-vision.ts';
import { includePaper } from '../lib/boards/ui-vision-paper.ts';
const board: Leaderboard = {
  benchmark: 'ui-vision-element-grounding',
  parts: {
    basic: { name: 'Basic', group: 'Task type' },
    functional: { name: 'Functional', group: 'Task type' },
    spatial: { name: 'Spatial', group: 'Task type' },

    basicEducation: {
      name: 'Education',
      group: 'Basic by category',
    },
    basicBrowsers: {
      name: 'Browsers',
      group: 'Basic by category',
    },
    basicDevelopment: {
      name: 'Development',
      group: 'Basic by category',
    },
    basicProductivity: {
      name: 'Productivity',
      group: 'Basic by category',
    },
    basicCreativity: {
      name: 'Creativity',
      group: 'Basic by category',
    },
    basicEntertainment: {
      name: 'Entertainment',
      group: 'Basic by category',
    },
    functionalEducation: {
      name: 'Education',
      group: 'Functional by category',
    },
    functionalBrowsers: {
      name: 'Browsers',
      group: 'Functional by category',
    },
    functionalDevelopment: {
      name: 'Development',
      group: 'Functional by category',
    },
    functionalProductivity: {
      name: 'Productivity',
      group: 'Functional by category',
    },
    functionalCreativity: {
      name: 'Creativity',
      group: 'Functional by category',
    },
    functionalEntertainment: {
      name: 'Entertainment',
      group: 'Functional by category',
    },
    spatialEducation: {
      name: 'Education',
      group: 'Spatial by category',
    },
    spatialBrowsers: {
      name: 'Browsers',
      group: 'Spatial by category',
    },
    spatialDevelopment: {
      name: 'Development',
      group: 'Spatial by category',
    },
    spatialProductivity: {
      name: 'Productivity',
      group: 'Spatial by category',
    },
    spatialCreativity: {
      name: 'Creativity',
      group: 'Spatial by category',
    },
    spatialEntertainment: {
      name: 'Entertainment',
      group: 'Spatial by category',
    },
    basicCommon: {
      name: 'Common apps',
      group: 'Basic by software frequency',
    },
    basicRare: {
      name: 'Rare apps',
      group: 'Basic by software frequency',
    },
    functionalCommon: {
      name: 'Common apps',
      group: 'Functional by software frequency',
    },
    functionalRare: {
      name: 'Rare apps',
      group: 'Functional by software frequency',
    },
    spatialCommon: {
      name: 'Common apps',
      group: 'Spatial by software frequency',
    },
    spatialRare: {
      name: 'Rare apps',
      group: 'Spatial by software frequency',
    },
  },
  stats: {
    basicDegradation: {
      name: 'Basic accuracy drop on rare apps',
      unit: '%',
      note: 'The authors report the change relative to common apps. A negative number means higher accuracy on rare apps.',
    },
    functionalDegradation: {
      name: 'Functional accuracy drop on rare apps',
      unit: '%',
      note: 'The authors report the change relative to common apps. A negative number means higher accuracy on rare apps.',
    },
    spatialDegradation: {
      name: 'Spatial accuracy drop on rare apps',
      unit: '%',
      note: 'The authors report the change relative to common apps. A negative number means higher accuracy on rare apps.',
    },
    basicTokens: {
      name: 'Basic mean output tokens',
      unit: 'tokens',
      note: 'The authors counted output tokens with the GPT-4 tokenizer.',
    },
    basicLatency: {
      name: 'Basic mean latency per query',
      unit: 'seconds',
      better: 'lower',
    },
    basicGpus: {
      name: 'Basic H100 GPUs',
      unit: 'count',
    },
  },
  url: sourceBoard.url,
  feed: sourceBoard.feed,
  terms: sourceBoard.terms,
  aliases: sourceBoard.aliases,
  fetch: async () => includePaper('element', await trackRows('^Element grounding$', '^.*$')),
};
export default board;
