// Bogdanov et al., ML4MD 2019, Table 2. Only the All row covers the benchmark.
// The four other tag sets are separate experiments with the same architecture.
import type { BoardPart, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://repositori.upf.edu/server/api/core/bitstreams/af8a35b7-1664-40ad-8978-33d4b2103c4c/content';
const sets = [
  ['genre', 'Genre', '95 55,215 3,547'],
  ['instrument', 'Instrument', '41 25,135 2,006'],
  ['mood', 'Mood/Theme', '59 18,486 1,533'],
  ['all', 'All', '195 55,609 3,565'],
  ['top50', 'Top-50', '50 54,380 3,517'],
];
const parts: Record<string,BoardPart> = {};
for (const [id, name] of sets) {
  if (id === 'all') continue;
  parts[id] = { name: name + ' ROC-AUC', group: 'Tag sets by ROC-AUC', unit: '%', better: 'higher' };
  parts[id + 'Pr'] = { name: name + ' PR-AUC', group: 'Tag sets by PR-AUC', unit: '%', better: 'higher' };
}
const board: Leaderboard = {
  benchmark: 'mtg-jamendo', url: 'https://hdl.handle.net/10230/42015', feed, static: 'paper', parts,
  terms: 'Universitat Pompeu Fabra provides the text of the authors’ MTG-Jamendo paper in its public repository.',
  headline: 'Mean tag-wise ROC-AUC for all tags in Table 2. The five splits retain 183 of the original 195 tags. The authors also evaluate four smaller tag sets.',
  stats: { pr: { name: 'All tags PR-AUC', unit: '%', better: 'higher' } },
  async fetch() {
    const paper = (await fetchText(feed)).replace(/\s+/g, ' ');
    if (!paper.includes('The MTG-Jamendo Dataset for Automatic Music Tagging') ||
        !paper.includes('87 genre tags, 40 instrument tags, and 56 mood/theme tags') ||
        !paper.includes('list of tags across all five splits') ||
        !paper.includes('Choi et al. (2016). It is a 5-layer convolutional neural network') ||
        !paper.includes('centered 29.1s audio segment. All models were trained for 100 epochs') ||
        !paper.includes('averages of tag-wise ROC-AUC and PR-AUC')) {
      throw new Error('Review MTG-Jamendo baseline protocol');
    }
    const table = paper.match(/Subset Tags Tracks Artists ROC-AUC PR-AUC (.+?) Table 2\. The MTG-Jamendo Dataset statistics and baseline results\./)?.[1];
    const cells = table?.split(' ') ?? [];
    if (cells.length !== 6 * sets.length) throw new Error('Missing MTG-Jamendo Table 2');
    let score: number | undefined;
    const metrics: Record<string,number> = {};
    for (const [id, name, counts] of sets) {
      const [label,tags,tracks,artists,roc,pr] = cells.splice(0,6);
      if (label !== name || [tags,tracks,artists].join(' ') !== counts ||
          ![roc,pr].every(value => /^\d+\.\d+$/.test(value) && Number(value) <= 100)) {
        throw new Error('Changed MTG-Jamendo tag set ' + name);
      }
      if (id === 'all') {
        score = Number(roc);
        metrics.pr = Number(pr);
      } else {
        metrics[id] = Number(roc);
        metrics[id + 'Pr'] = Number(pr);
      }
    }
    if (score === undefined) throw new Error('Missing all-tag baseline');
    return [{
      model: 'Choi et al. (2016) 5-layer CNN', score, metrics,
      setting: 'Five splits, centered 29.1 s clips, 100 epochs, Adam then SGD',
    }];
  },
};
export default board;
