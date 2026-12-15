// Table 17(a) reports the SA-V video test. Table 5 measures one-click image segmentation.
import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2408.00714';
const split = '|SA-V val|SA-V val|SA-V val|SA-V test|SA-V test|SA-V test';
const labels = ['\\mathcal{J}\\&\\mathcal{F}', '\\mathcal{J}', '\\mathcal{F}'];
const methods = new Set([
  'STCN', 'SwinB-AOT-L', 'SwinB-DeAOT-L', 'RDE', 'XMem', 'SimVOS-B', 'DEVA', 'Cutie-base', 'Cutie-base+',
  'SAM 2 (Hiera-B+)', 'SAM 2 (Hiera-L)', 'SAM 2 (Hiera-T) ‡', 'SAM 2 (Hiera-S) ‡',
  'SAM 2 (Hiera-B+) ‡', 'SAM 2 (Hiera-L) ‡',
]);
const board: Leaderboard = {
  benchmark: 'segment-anything-video', static: 'paper', url: feed + '#A7.T17', feed,
  terms: 'The authors publish the video segmentation results in their paper. https://arxiv.org/abs/2408.00714',
  headline: 'Table 17(a) reports SA-V test J&F after a first-frame mask prompt. J measures region overlap and F measures boundary accuracy. The authors report validation separately.',
  stats: {
    testJ: {name: 'Test region overlap (J)', unit: '%', better: 'higher'},
    testF: {name: 'Test boundary accuracy (F)', unit: '%', better: 'higher'},
    valJF: {name: 'Validation J&F', unit: '%', better: 'higher'},
    valJ: {name: 'Validation region overlap (J)', unit: '%', better: 'higher'},
    valF: {name: 'Validation boundary accuracy (F)', unit: '%', better: 'higher'},
  },
  async fetch() {
    const html = (await paperHtml(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const sections = html.match(/<figure\b[^>]*\bid=["']A7\.T17["'][^>]*>[\s\S]*?<\/figure>/gi) ?? [];
    if (sections.length !== 1 || !sections[0].includes('id="A7.F18.sf1"')) throw new Error('SA-V Table 17(a) missing');
    const tables = paperTables(sections[0]).map(grid);
    if (tables.length !== 1 || tables[0].length !== methods.size + 2 || tables[0][0].join('|') !== split ||
        tables[0][1].join('|') !== ['Method', ...labels, ...labels].join('|')) throw new Error('SA-V Table 17(a) changed');
    const rows = tables[0].slice(2).map(row => {
      const name = row[0].replace(/ \( [^()]+, \d{4}[a-z]? \)$/, '');
      if (row.length !== 7 || !methods.has(name)) throw new Error('SA-V Table 17(a) method changed');
      const [valJF, valJ, valF, score, testJ, testF] = row.slice(1).map(numberCell);
      if (![score, testJ, testF, valJF, valJ, valF].every(n => Number.isFinite(n) && n >= 0 && n <= 100) ||
          Math.abs((testJ + testF) / 2 - score) > 0.100001 || Math.abs((valJ + valF) / 2 - valJF) > 0.100001) {
        throw new Error('Invalid SA-V score or inconsistent J&F');
      }
      const model = name.replace(/ ‡$/, '');
      const setting = name.endsWith(' ‡') ? 'Trained only on SA-1B, SA-V and internal data' : undefined;
      return {model, setting, score, metrics: {testJ, testF, valJF, valJ, valF}};
    });
    return checked(rows, methods.size);
  },
};
export default board;
