import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'evalconvolearn',
  paper: '2608.07497',
  terms: 'Results from A1.tab1 of arXiv:2608.07497. The paper lists CC BY 4.0.',
  headline:
    'The appendix reports EvalConvoLearn as the mean of conversational and learner-behavior measures over three skills with eight conversations each. Claude Sonnet 4.6 tutors and judges each learner.',
  harnesses: 'system',
  stats: {
    conversationalScore: { name: 'Conversational score', unit: 'score', better: 'higher' },
    learnerBehavior: { name: 'Learner behavior', unit: 'score', better: 'higher' },
    conversationalTerm: { name: 'Conversational ± term', unit: 'score' },
    learnerBehaviorTerm: { name: 'Learner behavior ± term', unit: 'score' },
    overallTerm: { name: 'Overall ± term', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'A1.tab1',
      digest: '9b3362044a7751f3c543',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 5,
      figureDigest: 'd07ce39ed567d79fcdb3',
      names: { '1': 'GPT-4.1-mini', '2': 'GPT-4.1-mini', '3': 'GPT-4.1-mini', '4': 'GPT-4.1-mini' },
      settings: { '1': '3-shot tutor', '2': '0-shot tutor', '3': '3-shot tutor', '4': '0-shot tutor' },
      harnessNames: {
        '1': 'Binary Skills',
        '2': 'Binary Skills',
        '3': 'Conversation Summaries',
        '4': 'Conversation Summaries',
      },
      metrics: {
        conversationalScore: 3,
        learnerBehavior: 4,
        conversationalTerm: [3, 1, 'std'],
        learnerBehaviorTerm: [4, 1, 'std'],
        overallTerm: [5, 1, 'std'],
      },
    },
  ],
});
