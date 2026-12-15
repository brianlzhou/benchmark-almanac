// Le and Yang report the test error directly in the abstract. Only their
// ensemble reached the withheld test set. Table 2 contains validation results.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://cs231n.stanford.edu/reports/2015/pdfs/yle_project.pdf';
const board: Leaderboard = {
  benchmark:'tiny-imagenet-visual-recognition-challenge', feed, url:feed, static:'paper',
  terms:'Stanford hosts the authors’ public CS231n report. Its abstract reports the test error and Section 5.3 reports the corresponding test accuracy.',
  headline:'Top-1 error on the withheld Tiny ImageNet test set of 50 images per class across 200 classes. Only the final ensemble has a reported test score.',
  stats:{
    accuracy:{name:'Test accuracy',unit:'%',better:'higher'},
    validationAccuracy:{name:'Validation accuracy',unit:'%',better:'higher'},
    model8Params:{name:'Model 8 parameters',unit:'millions'},
    model9Params:{name:'Model 9 parameters',unit:'millions'},
  },
  async fetch() {
    const pages = (await pdfText(feed)).split('\f').map(t => t.replace(/\s+/g,' '));
    const error = pages[0].match(/with (0\.\d+) final error rate on the .{0,100}?test set\./);
    const ensemble = pages[3]?.match(/Ensemble (Model 8\+Model 9) Y (\d+\.\d+)/);
    const accuracy = pages[3]?.match(/final accuracy of the ensemble model on the test set is (0\.\d+)/);
    const params = pages[3]?.match(/parameters \(M\) (?:\d+\.\d+ ){7}(\d+\.\d+) (\d+)\b/);
    if (!pages[0].includes('Tiny ImageNet Visual Recognition Challenge Ya Le Xuan Yang') ||
        !pages[1]?.includes('200 object classes') || !pages[1].includes('50 validation images, and 50 test images') ||
        !pages[3]?.includes('56 × 56 × 3 without any flipping') || !pages[3].includes('Nonlinear Screen Val Accuracy (%)') ||
        !pages[3].includes('results are measured by top-1 error rate') || !pages[3].includes('Model 8 9 LReLu Y') ||
        !pages[3].includes('Model 9 16 ReLu Y') || !error || !accuracy || !ensemble || !params ||
        !pages[4]?.includes('test set is ' + accuracy[1]) || +error[1] + +accuracy[1] !== 1) {
      throw new Error('Review Tiny ImageNet test, validation and ensemble results');
    }
    return [{model:ensemble[1],models:ensemble[1].split('+'),score:Number(error[1] + 'e2'),submitter:'Ya Le and Xuan Yang',
      setting:'Screened training data, 9-layer LReLU and 16-layer ReLU, 56×56 center crop, no flip',
      metrics:{accuracy:Number(accuracy[1] + 'e2'),validationAccuracy:+ensemble[2],model8Params:+params[1],model9Params:+params[2]}}];
  },
};
export default board;
