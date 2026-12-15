// Each paper reports a single accuracy for its own full detector. Most historical
// numbers copied into their comparison tables are image-wise figures only.
// Do not present a single partition, alternate backbone or kernel ablation as another system.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC12677535/fullTextXML';
const second = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11679106/fullTextXML';
const board: Leaderboard = {
  benchmark: 'cornell-grasping-dataset', static: 'paper', feed,
  url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0337599',
  terms: 'The GR-AttNet and G-RCenterNet authors publish their results in PLOS ONE and Sensors. Europe PMC supplies the article XML under the respective open licences.',
  headline: 'A correct grasp has an angle error within 30 degrees and rectangle overlap above 25%. Both studies report accuracy on the 1,035-image Cornell dataset.',
  stats: {
    latency: { name: 'Time per image', unit: 'ms', better: 'lower', note: 'G-RCenterNet reports an approximate time. The studies used different hardware.' },
    rate: { name: 'Initial learning rate', unit: 'score' },
    epochs: { name: 'Training epochs', unit: 'count' },
    batch: { name: 'Batch size', unit: 'count' },
    fps: { name: 'Frames per second', unit: 'count', better: 'higher' },
    deviation: { name: 'Accuracy standard deviation', unit: '%', better: 'lower' },
  },
  async fetch() {
    const [att, center] = await Promise.all([fetchText(feed), fetchText(second)]);
    const [h, ...comparison] = jatsTable(att, 'pone.0337599.t003', 8, 5);
    const kernels = jatsTable(att, 'pone.0337599.t002', 9, 6);
    const main = comparison.find(r => r[0] === 'ours' && r[1] === 'GR-AttNet');
    const run = kernels.find(r => r.slice(0, 3).join('|') === '√||√');
    if (h.join('|') !== 'Author|Network structure|Accuracy(%)|Parameters|Speed(ms)' || kernels[1][4] !== 'Cornell' ||
        !main || !run || main[3] !== run[3] || !main[3].endsWith('M') || !text(att).includes('five-fold cross-validation') ||
        !text(att).includes('1,035 RGB-D images')) throw new Error('GR-AttNet evaluation changed');
    const [mean, spread] = run[4].split(' ± ');
    if (mean !== main[2]) throw new Error('GR-AttNet mean differs across tables');
    const [head, ...results] = jatsTable(center, 'sensors-24-08141-t003', 10, 4);
    const proposed = results.find(r => r[0] === 'Proposed' && r[1] === 'G-RCenterNet');
    const backbone = jatsTable(center, 'sensors-24-08141-t002', 5, 3).find(r => r[0] === 'ResNet50 (Proposed)');
    const latency = text(center).match(/on the Cornell Grasp Dataset, with an image processing time of approximately (\d+) ms/);
    const train = text(center).match(/The Adam optimizer is used for training, with key parameters set as follows: batch size of (\d+), an initial learning rate of ([\d.]+), and a total of (\d+) training epochs/);
    if (!proposed || !backbone || !latency || !train || head.join('|') !== 'Source|Method|Accuracy (%)|FPS' ||
        proposed[2] !== backbone[1] || proposed[3] !== backbone[2] || !text(center).includes('1035 images')) {
      throw new Error('G-RCenterNet results changed');
    }
    return checked([
      { model: main[1], submitter: 'Zhou et al.', score: publishedNumber(mean, 100), params: publishedNumber(main[3].slice(0, -1)) / 1000,
        setting: 'Five-fold cross-validation, 3 × 3 and 7 × 7 kernels',
        metrics: { latency: publishedNumber(main[4]), deviation: publishedNumber(spread, 100) } },
      { model: proposed[1], submitter: 'Bai et al.', score: publishedNumber(proposed[2], 100), setting: 'ResNet50 backbone, Adam',
        metrics: { latency: publishedNumber(latency[1]), fps: publishedNumber(proposed[3]),
          batch: publishedNumber(train[1]), rate: publishedNumber(train[2]), epochs: publishedNumber(train[3]) },
        link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11679106/#sensors-24-08141-t003' },
    ], 2);
  },
};
export default board;
