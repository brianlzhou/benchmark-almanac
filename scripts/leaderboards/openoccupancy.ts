// OpenOccupancy benchmarks surrounding 3D semantic occupancy perception on nuScenes-Occupancy.
// Table 2 reports validation semantic mIoU (%), geometric IoU (%), and per-class IoU across 16 semantic
// classes for camera, camera-depth, LiDAR, and multimodal methods. Generic unnamed C/L/M-baseline rows
// are skipped while the named CONet models and six external baselines are imported.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/ICCV2023/papers/Wang_OpenOccupancy_A_Large_Scale_Benchmark_for_Surrounding_Semantic_Occupancy_Perception_ICCV_2023_paper.pdf';

const classMeta: [string, string][] = [
  ['barrier', 'Barrier'],
  ['bicycle', 'Bicycle'],
  ['bus', 'Bus'],
  ['car', 'Car'],
  ['constVeh', 'Construction vehicle'],
  ['motorcycle', 'Motorcycle'],
  ['pedestrian', 'Pedestrian'],
  ['trafficCone', 'Traffic cone'],
  ['trailer', 'Trailer'],
  ['truck', 'Truck'],
  ['driveSuf', 'Driveable surface'],
  ['otherFlat', 'Other flat'],
  ['sidewalk', 'Sidewalk'],
  ['terrain', 'Terrain'],
  ['manmade', 'Manmade'],
  ['vegetation', 'Vegetation'],
];

const inputLabel: Record<string, string> = {
  C: 'Camera',
  'C&D': 'Camera and depth',
  L: 'LiDAR',
  'C&L': 'Camera and LiDAR',
};

const board: Leaderboard = {
  benchmark: 'openoccupancy',
  static: 'paper',
  url: 'https://github.com/JeffWang987/OpenOccupancy',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/ICCV2023.',
  parts: Object.fromEntries(classMeta.map(([k, name]) => [k, { name, unit: '%' }])),
  stats: {
    iou: { name: 'Geometric IoU', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2: Performance on nuScenes-Occupancy (validation set).')[0]?.split('\f').at(-1);
    if (!section?.includes('MonoScene') || !section.includes('M-CONet')) {
      throw new Error('Missing OpenOccupancy Table 2');
    }
    const num18 = Array.from({ length: 18 }, () => '(\\d+(?:\\.\\d+)?)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z0-9][^\\n]*?)\\s+(C&D|C&L|C|L)\\s+[✓✗]\\s+${num18}\\s*$`, 'gm');
    const rows: LeaderboardRow[] = [];
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].replace(/\s*\[\d+\]\s*/g, '').replace(/\s*\(ours\)\s*/i, '').trim();
      if (/^[CLM]-baseline$/i.test(model)) continue;
      const input = inputLabel[m[2]] ?? m[2];
      const vals = m.slice(3).map(Number);
      const metrics: Record<string, number> = { iou: vals[0] };
      classMeta.forEach(([k], idx) => { metrics[k] = vals[idx + 2]; });
      rows.push({ model, setting: input, score: vals[1], metrics });
    }
    return checked(rows, 9);
  },
};

export default board;
