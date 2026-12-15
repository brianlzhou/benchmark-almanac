import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables } from '../html.ts';
import { paperHtml, numberCell } from './arxiv-throttled.ts';

// Table 3 and Figure 14 report separate tasks, distinct from the VOC and COCO detection boards.
const feed = 'https://arxiv.org/html/2508.10104';
const specs = {
  'pascal-voc-2012-semantic-segmentation-linear': ['S6.T3', 5, 'VOC'],
  'pascal-voc-2007-object-discovery': ['S6.F14', 3, 'VOC07'],
  'pascal-voc-2012-object-discovery': ['S6.F14', 4, 'VOC12'],
  'coco20k-object-discovery': ['S6.F14', 5, 'COCO'],
} as const;
type Task = keyof typeof specs;

function read(html: string, task: Task): LeaderboardRow[] {
  const [id, column, label] = specs[task];
  const linear = id === 'S6.T3';
  const found = (html.match(/<figure\b[^>]*>[\s\S]*?<\/figure>/g) ?? []).filter(v => v.split('>', 1)[0].includes('id="' + id + '"'));
  const hash = linear ? '6988d1d9f5421639a39389fc40b9c5b4f0b3752d40466a5a95b3478613e12d2d' : '0bf8a92d6c85388a93d44f1e06df1d289e18b750c3c24aeba3f71ceb8053e2c9';
  if (found.length !== 1 || createHash('sha256').update(found[0]).digest('hex') !== hash) throw Error('Changed DINOv3 results: ' + id);
  // Appendix D.1 resolves VOC as VOC12. Appendix D.4 resolves COCO as COCO20K and sets strict IoU > 0.5.
  const required = linear
    ? ['VOC12', 'mean Intersection-over-Union']
    : ['COCO20K is a subset', '19,817', 'exceeds 0.5', '0 and 0.4 in increments of 0.05'];
  const sec = linear ? 'A4.SS1' : 'A4.SS4';
  const sections = html.split('id="' + sec + '"');
  if (sections.length !== 2 || required.some(s => !sections[1].split(linear ? 'id="A4.SS2"' : 'id="A4.SS5"', 1)[0].includes(s))) throw Error('Changed DINOv3 protocol: ' + sec);
  const grid = tables(found[0]);
  const header = grid[0]?.[linear ? 1 : 0];
  if (grid.length !== 1 || grid[0].length !== 13 || header[0]?.text !== 'Method' || header[1]?.text !== 'ViT' || header[column]?.text !== label) {
    throw Error('Changed DINOv3 columns');
  }
  return (linear ? [3,4,6,7,9,10,11,12] : [2,3,5,6,8,9,10,11,12]).map(index => {
    const row = grid[0][index].map(cell => cell.text);
    const model = row[0] + ' ViT-' + row[1];
    const score = numberCell(row[column]);
    if (row.length !== (linear ? 9 : 6) || !row[0] || !/\/1[46]$/.test(row[1]) || score < 0 || score > 100) throw Error('Bad DINOv3 result');
    const side = row[1].endsWith('/14') ? 448 : 512;
    const setting = linear ? 'Linear probe, ' + side + ' × ' + side + ' pixels' : 'TokenCut, full resolution, threshold sweep';
    return { model, score, setting };
  });
}

export function dinoVision(benchmark: Task): Leaderboard {
  const linear = specs[benchmark][0] === 'S6.T3';
  return {
    benchmark,
    url: 'https://arxiv.org/abs/2508.10104',
    feed, static: 'paper',
    host: 'DINOv3 authors',
    terms: 'Siméoni and colleagues report these scores in Table 3 and Figure 14 of the DINOv3 paper.',
    headline: linear
      ? 'Mean intersection over union for a linear classifier trained on 1,024 patch tokens from each frozen image encoder.'
      : 'Percentage of images where a single predicted bounding box has intersection over union above 0.5 with any reference box.',
    aliases: {
      'DINOv3 ViT-7B/16': 'dinov3-vit-7b',
      'DINOv2 ViT-g/14': 'dinov2-giant',
      ...(linear ? {} : { 'DINO ViT-B/16': 'dino' }),
    },
    async fetch() { return read(await paperHtml(feed), benchmark); },
  };
}
