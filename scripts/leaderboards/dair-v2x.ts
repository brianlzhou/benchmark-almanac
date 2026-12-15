import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'dair-v2x',
  paper: '2204.05575',
  terms: 'Results from Table 3 of arXiv:2204.05575. The paper lists CC Zero.',
  headline:
    'Table 3 reports overall cooperative 3D detection AP at 0.5 IoU. Each setup uses vehicle-centered ground truth. Asynchronous runs replace the infrastructure input with an earlier frame.',
  parts: {
    range0: { name: '0 to 30 m', group: 'Distance' },
    range1: { name: '30 to 50 m', group: 'Distance' },
    range2: { name: '50 to 100 m', group: 'Distance' },
  },
  stats: {
    bev: { name: 'Bird’s-eye view AP', unit: '%', better: 'higher' },
    bev0: { name: 'Bird’s-eye view AP at 0 to 30 m', unit: '%', better: 'higher' },
    bev1: { name: 'Bird’s-eye view AP at 30 to 50 m', unit: '%', better: 'higher' },
    bev2: { name: 'Bird’s-eye view AP at 50 to 100 m', unit: '%', better: 'higher' },
    bytes: { name: 'Average transmission (bytes)', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '5a30839040be1bab4d35',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 2,
      score: 4,
      settings: {
        '2': 'Image, Veh.-Only, VIC-Sync',
        '3': 'Image, Inf.-Only, VIC-Sync',
        '4': 'Image, Late Fusion, VIC-Sync',
        '5': 'Pointcloud, Veh.-Only, VIC-Sync',
        '6': 'Pointcloud, Inf.-Only, VIC-Sync',
        '7': 'Pointcloud, Late Fusion, VIC-Sync',
        '8': 'Pointcloud, Early Fusion, VIC-Sync',
        '9': 'Pointcloud, Late Fusion, VIC-Async-1',
        '10': 'Pointcloud, Late Fusion, VIC-Async-2',
        '11': 'Pointcloud, Early Fusion, VIC-Async-1',
        '12': 'Pointcloud, TCLF, VIC-Async-1',
        '13': 'Pointcloud, TCLF, VIC-Async-2',
      },
      metrics: { range0: 5, range1: 6, range2: 7, bev: 8, bev0: 9, bev1: 10, bev2: 11, bytes: 12 },
    },
  ],
});
