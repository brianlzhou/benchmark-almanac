import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'acpbench-hard',
  paper: '2503.24378',
  terms: 'Results from Table 3 of arXiv:2503.24378. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 3 reports DeepSeek V3 accuracy averaged over eight tasks with natural language, PDDL and combined prompts. The comparison tables for other models report only separate task scores.',
  parts: {
    applicability: { name: 'Applicability', unit: '%', better: 'higher' },
    actionReachability: { name: 'Action reachability', unit: '%', better: 'higher' },
    justification: { name: 'Justification', unit: '%', better: 'higher' },
    landmarks: { name: 'Landmarks', unit: '%', better: 'higher' },
    nextAction: { name: 'Next action', unit: '%', better: 'higher' },
    progression: { name: 'Progression', unit: '%', better: 'higher' },
    reachability: { name: 'Reachability', unit: '%', better: 'higher' },
    validation: { name: 'Validation', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S7.T3',
      digest: '92d957e2e10f157f11de',
      rows: [1, 2, 3],
      model: 0,
      score: [9, 100],
      figureDigest: '4a561f481e26727bc7b0',
      names: { '1': 'DeepSeek V3', '2': 'DeepSeek V3', '3': 'DeepSeek V3' },
      setting: 0,
      metrics: {
        applicability: [1, 100],
        actionReachability: [2, 100],
        justification: [3, 100],
        landmarks: [4, 100],
        nextAction: [5, 100],
        progression: [6, 100],
        reachability: [7, 100],
        validation: [8, 100],
      },
    },
  ],
});
