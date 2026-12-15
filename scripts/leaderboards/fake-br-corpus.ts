// Monteiro et al., Table 5. All configurations use the same length-matched corpus.
// The first six columns are class-specific. Only the last one is overall accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://sites.icmc.usp.br/taspardo/PROPOR2018-MonteiroEtAl.pdf';
const board: Leaderboard = {
  benchmark: 'fake-br-corpus', feed, url: feed, static: 'paper',
  terms: 'The corpus authors publish their classification results in the public PROPOR 2018 paper.',
  headline: 'Accuracy on length-matched Brazilian Portuguese articles using five-fold cross-validation.',
  stats: {
    fakeP: { name: 'Precision, fake', unit: '%', better: 'higher' },
    trueP: { name: 'Precision, true', unit: '%', better: 'higher' },
    fakeR: { name: 'Recall, fake', unit: '%', better: 'higher' },
    trueR: { name: 'Recall, true', unit: '%', better: 'higher' },
    fakeF: { name: 'F-measure, fake', unit: '%', better: 'higher' },
    trueF: { name: 'F-measure, true', unit: '%', better: 'higher' },
  },
  async fetch() {
    const src = await pdfText(feed);
    const flat = src.replace(/\s+/g, ' ');
    const table = flat.split('Table 5. Classification results.')[1]?.split('Bag of words alone could')[0];
    if (!table?.includes('Precision Recall F-Measure Features Accuracy Fake True Fake True Fake True') ||
        !flat.includes('LinearSVC') || !flat.includes('5-fold cross-') || !flat.includes('truncating the longer texts')) {
      throw new Error('Unexpected Fake.Br protocol or columns');
    }
    const body = table.split('Fake True Fake True Fake True')[1]
      .replace(/Pausality \+ emotiveness \+ ([0-9. ]+) uncertainty \+ non-immediacy/, 'Pausality + emotiveness + uncertainty + non-immediacy $1');
    const rows: LeaderboardRow[] = [];
    for (const m of body.matchAll(/([^0-9]+?)((?:0\.\d{2} ){6}0\.\d{2})(?= |$)/g)) {
      const [fakeP, trueP, fakeR, trueR, fakeF, trueF, score] = m[2].split(' ').map(s => Math.round(+s * 100));
      rows.push({ model: 'LinearSVC', setting: m[1].trim(), score, metrics: {fakeP, trueP, fakeR, trueR, fakeF, trueF} });
    }
    const mlp = flat.match(/Multilayer Perceptron could achieve (\d+)% of accuracy/);
    if (!mlp || rows.length !== 11 || rows.at(-1)?.setting !== 'All the features') throw new Error('Incomplete Fake.Br results');
    rows.push({ model: 'Multilayer Perceptron', setting: 'Scikit-learn defaults', score: Number(mlp[1]) });
    return rows;
  },
};
export default board;
