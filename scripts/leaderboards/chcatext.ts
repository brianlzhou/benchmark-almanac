// Section 5.1 uses RBT3 and reports five-seed means. Table 3 changes the
// extraction method or encoder, and the constraints row ablates TRACER.
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'chcatext',
  paper: '2304.14662',
  terms: 'Paper and license at https://arxiv.org/abs/2304.14662',
  parts: {
    headingP: 'Heading precision', headingR: 'Heading recall', headingF1: 'Heading F1',
    textP: 'Text precision', textR: 'Text recall', textF1: 'Text F1',
    overallP: 'Overall precision', overallR: 'Overall recall',
  },
  blocks: [{
    anchor: 'S5.T3', digest: 'af0e8951fc170f5583fe', figureDigest: '198eb8b36716c7b4dcdf',
    rows: [2, 3, 4, 5, 6], model: 0, score: 9, trialCount: 5,
    names: { 2: 'RBT3', 3: 'RBT3', 4: 'RBT3', 5: 'RBT3', 6: 'WikiBert' },
    harnessNames: { 2: 'Pipeline', 3: 'Tagging', 4: 'TRACER', 5: 'TRACER', 6: 'TRACER' },
    settings: { 5: 'Without constraints' },
    metrics: { headingP: 1, headingR: 2, headingF1: 3, textP: 4, textR: 5, textF1: 6, overallP: 7, overallR: 8 },
  }],
});
