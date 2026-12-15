// EgoEditBench, arXiv 2512.06065. The Snap demo page contains a commented
// EditVerseBench table. Ignore it and the EditVerseBench side of Table 1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2512.06065';
const tasks = {
  addObject: 'Add Object', changeCamera: 'Change Camera Pose', changeObject: 'Change Object',
  changeBackground: 'Change Background', combined: 'Combined (Multi-Task)', depthToVideo: 'Depth-to-Video',
  addEffect: 'Add Effect', videoToPose: 'Video-to-Pose', poseToVideo: 'Pose-to-Video', reasoning: 'Reasoning',
  removeObject: 'Remove Object', sketchToVideo: 'Sketch-to-Video', stylization: 'Stylization',
  videoToDepth: 'Video-to-Depth', videoToSketch: 'Video-to-Sketch',
};
const categories = 'Method|Add|Cam. Mov.|Change|Chg. BG|Combined|Depth2Vid|Effect|Vid2Pose.|Pose2Vid|Reasoning|Remove|Sketch2Vid|Stylization|Vid2Depth|Vid2Sketch|Overall';
const methods = ['TokenFlow', 'STDF', 'Señorita-2M', 'AnyV2V', 'InsV2V', 'Lucy Edit', 'EgoEdit', 'StreamDiffusion', 'StreamDiffusionV2', 'EgoEdit-RT'];
const metrics = ['VLM \\uparrow', 'PS \\uparrow', 'TA \\uparrow', 'TC \\uparrow'];
const marker = '^{{}^{\\ddagger}}';

function read(html: string, id: string, caption: string, rows: number, width: number) {
  const figures = html.match(new RegExp('<figure\\b[^>]*\\bid=["\']' + id.replace('.', '\\.') + '["\'][^>]*>[\\s\\S]*?</figure>', 'gi')) ?? [];
  if (figures.length !== 1 || !text(figures[0]).includes(caption)) throw new Error('Missing EgoEditBench caption ' + id);
  const tables = paperTables(figures[0]).map(grid);
  if (tables.length !== 1 || tables[0].length !== rows || tables[0].some(r => r.length !== width)) {
    throw new Error('EgoEditBench table dimensions changed ' + id);
  }
  return tables[0];
}

function value(cell: string, max = 100) {
  const v = numberCell(cell);
  if (!Number.isFinite(v) || v < 0 || v > max) throw new Error('Invalid EgoEditBench score');
  return v;
}

const board: Leaderboard = {
  benchmark: 'egoeditbench', static: 'paper', url: feed + '#S5.T1', feed,
  terms: 'The authors publish these tables in the benchmark paper. https://arxiv.org/abs/2512.06065',
  headline: 'Table 1 reports editing quality from a vision-language judge. Each of 15 tasks has equal weight. Table 5 supplies individual task scores when their mean agrees with Table 1.',
  parts: tasks,
  stats: {
    pickScore: {name: 'Pick Score', unit: 'score', better: 'higher'},
    videoAlign: {name: 'Video text alignment', unit: 'score', better: 'higher'},
    clipConsistency: {name: 'CLIP temporal consistency', unit: 'score', better: 'higher'},
    latency: {name: 'First chunk latency', unit: 'ms', better: 'lower', note: 'Table 2 measures recording, encoding, editing and decoding on one H100 at 512 × 384.'},
    throughput: {name: 'Throughput (frames per second)', unit: 'count', better: 'higher', note: 'Table 2 gives frames per second including the autoencoder on one H100 at 512 × 384.'},
  },
  async fetch() {
    const html = (await paperHtml(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const main = read(html, 'S5.T1', 'Table 1: Quantitative comparison of the baseline models and our method on EgoEditBench and EditVerseBench', 13, 10);
    const top = ['Method', 'Family', ...Array(4).fill('EgoEditBench'), ...Array(4).fill('EditVerseBench [ 25 ]')];
    if (main[0].join('|') !== top.join('|') || main[1].join('|') !== ['Method', 'Family', ...metrics, ...metrics].join('|')) {
      throw new Error('EgoEditBench Table 1 header changed');
    }
    const detail = read(html, 'A5.T5', 'Breakdown of per-category EgoEditBench VLM scores', 12, 17);
    if (detail[0].join('|') !== categories) throw new Error('EgoEditBench Table 5 header changed');
    const byName = new Map(detail.slice(1).map(r => [r[0], r]));
    if (byName.size !== 11 || !byName.has('EgoEdit-DMD')) throw new Error('EgoEditBench Table 5 methods changed');
    // DMD has incompatible published totals across Tables 2, 5 and 6. Skip that ablation.
    const speed = read(html, 'S5.T2', 'EgoEditBench VLM score, latency and throughput analysis', 14, 4);
    if (speed[0].join('|') !== '|No Distill.|DMD [ 73 ]|Self Forcing [ 23 ]' || speed[3][0] !== 'VLM-Eval \\uparrow' ||
        speed[6][1] !== 'First Chunk Latency [ms]' || speed[10][0] !== 'Total' ||
        speed[11][1] !== 'Throughput [fps]' || speed[13][0] !== 'Model + AE') {
      throw new Error('EgoEditBench Table 2 header changed');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(2)) {
      if (r[0] === 'EditVerse^{\\dagger} [ 25 ]' && r.slice(2, 6).every(x => x === '—')) continue;
      const label = r[0].replace(/\s*\[ \d+ \]$/, '').replace(/ \(ours\)$/, '');
      const propagated = label.endsWith(marker);
      const model = propagated ? label.slice(0, -marker.length) : label;
      if (!methods.includes(model) || propagated !== ['Señorita-2M', 'AnyV2V'].includes(model) ||
          propagated !== (r[1] === 'First-frame propagation')) throw new Error('EgoEditBench method changed');
      const score = value(r[2], 9);
      const values: Record<string, number> = {pickScore: value(r[3]), videoAlign: value(r[4]), clipConsistency: value(r[5])};
      const task = byName.get(model);
      if (!task) throw new Error('Missing EgoEditBench task row');
      // Compare the mean of the 15 published task cells to Table 1, with
      // tolerance for rounding both the cells and the headline to 2 decimals.
      const parts = task.slice(1, 16).map(s => value(s, 9));
      // The 15 EgoEdit-RT cells average 7.63. Tables 1 and 2 give 7.71.
      // Preserve the primary score and withhold the disputed breakdown.
      if (model !== 'EgoEdit-RT') {
        if (Math.abs(parts.reduce((a, b) => a + b, 0) / 15 - score) > 0.010001) throw new Error('Inconsistent EgoEditBench task scores');
        Object.keys(tasks).forEach((key, i) => {values[key] = parts[i];});
      }
      const column = model === 'EgoEdit' ? 1 : model === 'EgoEdit-RT' ? 3 : 0;
      if (column) {
        if (value(speed[3][column], 9) !== score) throw new Error('EgoEditBench speed measurement refers to another run');
        values.latency = value(speed[10][column], 1e6);
        values.throughput = value(speed[13][column], 1e6);
      }
      rows.push({model, score, metrics: values, ...(propagated ? {setting: 'First frame edited by EgoEdit'} : {})});
    }
    return checked(rows, methods.length);
  },
};
export default board;
