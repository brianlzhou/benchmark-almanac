import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, fields, checked } from '../lib/boards/project-site-tables.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const feed = 'https://kszg-11.github.io/PVBench-Website/';

const figure = 'https://kszg-11.github.io/PVBench-Website/assets/results.png?v=20261016-results-3';
const digest = '83198f3adf456a968d03d55481a0c5bada542f865ae99fe0d51a0f12f5e26cca';
const domains = {
  csf: 'Conditional and semantic fidelity', bc: 'Behavioral, causal and commonsense',
  ptq: 'Perceptual and temporal quality', gs: 'Geometric and spatial',
  mfs: 'Material properties and field states', kp: 'Kinematic and spatiotemporal persistence',
  mc: 'Mechanical plausibility and conservation laws',
};
type Layers = [number, number, number, number];
function pair(model: string, t2v: Layers, i2v: Layers): LeaderboardRow[] {
  return [t2v, i2v].map(([semantic, perceptual, physical, score], i) => ({
    model, setting: i ? 'I2V' : 'T2V', score, metrics: { semantic, perceptual, physical },
  }));
}

const board: Leaderboard = {
  benchmark: 'pvbench', url: 'https://kszg-11.github.io/PVBench-Website/#results', feed, static: 'paper',
  terms: 'The authors publish this results table on their public project site. The site terms apply.',
  headline: 'The authors report a total out of 100 for each way of generating video. Text and image inputs cover the same 600 scenes.',
  parts: {
    semantic: { name: 'Semantic', group: 'Layer' }, perceptual: { name: 'Perceptual', group: 'Layer' },
    physical: { name: 'Physical', group: 'Layer' },
    ...Object.fromEntries(Object.entries(domains).map(([k, name]) => [k, { name, group: 'Domain' }])),
  },
  async fetch() {
    const html = await fetchText(feed);
    if (!html.includes('assets/results.png?v=20261016-results-3') || !html.includes('600 carefully designed scenes'))
      throw new Error('PVBench figure or scene set changed');
    const rows = await checkedImageRows(figure, digest, [
      ...pair('SANA-Video 2.0', [48, 58, 38, 44], [42, 48, 32, 37]),
      ...pair('Wan2.1', [55, 63, 38, 47], [66, 59, 37, 49]),
      ...pair('Wan2.2', [64, 68, 37, 49], [74, 67, 40, 54]),
      ...pair('LingBot-Video', [67, 58, 37, 49], [72, 58, 44, 55]),
      ...pair('MiniMax H3', [84, 55, 42, 56], [87, 62, 41, 58]),
      ...pair('Seedance 2.5', [88, 68, 48, 63], [89, 68, 46, 62]),
    ]);
    const table = siteTable(html, 'Config.|Model|Semantic layer|Perceptual layer|Physical layer', 'CSF|BC|PTQ|GS|MFS|KP|MC');
    const remaining = new Set(rows);
    let setting = '';
    for (const cells of table) {
      if (cells[0].attrs.class === 'config-name') setting = cells.shift()!.text;
      const model = cells.shift()!.text;
      const row = rows.find((r) => r.model === model && r.setting === setting);
      if (!row || !remaining.delete(row)) throw new Error('PVBench model or configuration changed');
      const scores = fields(Object.keys(domains), cells.map((c) => ({ ...c, text: c.text.replace(/\s*\*$/, '') })));
      row.metrics = { ...row.metrics, ...scores };
    }
    if (remaining.size) throw new Error('PVBench domain table incomplete');
    return checked(rows, 0, 100);
  },
};
export default board;
