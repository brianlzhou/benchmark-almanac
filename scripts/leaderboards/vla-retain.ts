import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'vla-retain',
  paper: '2610.27698',
  terms:
    'Results from Tables 3, 6, 8, 10, 11 and 13–20 of arXiv:2610.27698. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports overall success across all seven LIBERO-Plus perturbation dimensions after targeted vision tuning. The base checkpoint results remain separate measures. Table 13 tests three training seeds on a separate 560-episode camera-view subset. Tables 14–20 give pointwise 95% cluster-bootstrap intervals for gains.',
  stats: {
    baseTarget: { name: 'Base target success', unit: '%', better: 'higher' },
    target: { name: 'Tuned target success', unit: '%', better: 'higher' },
    targetGain: { name: 'Target gain (percentage points)', unit: 'score', better: 'higher' },
    otherGain: { name: 'Off-target gain (percentage points)', unit: 'score', better: 'higher' },
    worstGain: { name: 'Worst off-target gain (percentage points)', unit: 'score', better: 'higher' },
    baseline: { name: 'Base overall success', unit: '%', better: 'higher' },
    totalGain: { name: 'Overall gain (percentage points)', unit: 'score', better: 'higher' },
    visionParameters: {
      name: 'Visual parameters',
      unit: 'millions',
      note: 'Table 6 includes the visual backbone and connector.',
    },
    visionShare: { name: 'Visual share', unit: '%' },
    originalBase: { name: 'Original LIBERO · Base success', unit: '%', better: 'higher' },
    originalTuned: { name: 'Original LIBERO · Tuned success', unit: '%', better: 'higher' },
    originalChange: { name: 'Original LIBERO · Change (percentage points)', unit: 'score', better: 'higher' },
    seed42Target: {
      name: 'Seed 42 · Target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed42Off: {
      name: 'Seed 42 · Off-target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed42Overall: {
      name: 'Seed 42 · Overall gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed43Target: {
      name: 'Seed 43 · Target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed43Off: {
      name: 'Seed 43 · Off-target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed43Overall: {
      name: 'Seed 43 · Overall gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed44Target: {
      name: 'Seed 44 · Target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed44Off: {
      name: 'Seed 44 · Off-target gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
    seed44Overall: {
      name: 'Seed 44 · Overall gain (percentage points)',
      unit: 'score',
      better: 'higher',
      note: 'Camera-view sensitivity study on the fixed 560-episode subset.',
    },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '27bf6405b1d2b9f0d21c',
      rows: [3, 4, 5, 6, 7],
      model: 0,
      score: 7,
      figureDigest: '65aa072ba0380a11eb39',
      names: {
        '3': 'OpenVLA-OFT (camera-view tuning)',
        '4': 'π 0.5 (camera-view tuning)',
        '5': 'InternVLA-A1.5 (camera-view tuning)',
        '6': 'NORA-1.5 (camera-view tuning)',
        '7': 'X-VLA (camera-view tuning)',
      },
      parameterCounts: { '3': 7.54, '4': 3.62, '5': 2.69, '6': 3.99, '7': 0.88 },
      metrics: { baseTarget: 1, target: 2, targetGain: 3, otherGain: 4, worstGain: 5, baseline: 6, totalGain: 8 },
      supplements: [
        {
          anchor: 'A1.T6',
          digest: '5c13236fb2e074fc26b0',
          figureDigest: '6180a2fc73204b6401e7',
          rows: [1, 2, 3, 4, 5],
          model: 0,
          metrics: { visionParameters: [1, 1e-6, 'million'], visionShare: 3 },
        },
        {
          anchor: 'A1.T8',
          digest: '1e4569adef370c4130f4',
          figureDigest: '0e7a4176b621e1d8f40f',
          rows: [2, 3, 4, 5, 6],
          model: 0,
          metrics: { originalBase: 1, originalTuned: 2, originalChange: 3 },
        },
      ],
    },
    {
      anchor: 'S5.T3',
      digest: '27bf6405b1d2b9f0d21c',
      rows: [9, 10, 11, 12, 13],
      model: 0,
      score: 7,
      figureDigest: '65aa072ba0380a11eb39',
      names: {
        '9': 'OpenVLA-OFT (sensor-noise tuning)',
        '10': 'π 0.5 (sensor-noise tuning)',
        '11': 'InternVLA-A1.5 (sensor-noise tuning)',
        '12': 'NORA-1.5 (sensor-noise tuning)',
        '13': 'X-VLA (sensor-noise tuning)',
      },
      parameterCounts: { '9': 7.54, '10': 3.62, '11': 2.69, '12': 3.99, '13': 0.88 },
      metrics: { baseTarget: 1, target: 2, targetGain: 3, otherGain: 4, worstGain: 5, baseline: 6, totalGain: 8 },
      supplements: [
        {
          anchor: 'A1.T6',
          digest: '5c13236fb2e074fc26b0',
          figureDigest: '6180a2fc73204b6401e7',
          rows: [1, 2, 3, 4, 5],
          model: 0,
          metrics: { visionParameters: [1, 1e-6, 'million'], visionShare: 3 },
        },
        {
          anchor: 'A1.T8',
          digest: '1e4569adef370c4130f4',
          figureDigest: '0e7a4176b621e1d8f40f',
          rows: [2, 3, 4, 5, 6],
          model: 0,
          metrics: { originalBase: 1, originalTuned: 4, originalChange: 5 },
        },
      ],
    },
  ],
};
const paper = publishedArxiv(config);

const dimensions = [
  ['cameraView', 'Camera view'],
  ['robotState', 'Robot state'],
  ['language', 'Language'],
  ['lighting', 'Lighting'],
  ['background', 'Background'],
  ['sensorNoise', 'Sensor noise'],
  ['objectLayout', 'Object layout'],
] as const;
const suites = [
  ['Spatial', 'Spatial'],
  ['Object', 'Object'],
  ['Goal', 'Goal'],
  ['Libero10', 'LIBERO-10'],
  ['All', 'All suites'],
] as const;
const parts: NonNullable<Leaderboard['parts']> = {};
const stats: NonNullable<Leaderboard['stats']> = { ...paper.stats };
for (const [d, name] of dimensions) {
  stats[d + 'Gain'] = {
    name: name + ' gain (percentage points)',
    unit: 'score',
    better: 'higher',
    note: 'Tables 16–20 report paired changes with pointwise 95% cluster-bootstrap intervals.',
  };
  for (const [s, suite] of suites) {
    parts[d + s + 'Tuned'] = { name: suite, group: name, unit: '%', better: 'higher' };
    stats[d + s + 'Base'] = { name: name + ' · ' + suite + ' base success', unit: '%', better: 'higher' };
  }
}

export default {
  ...paper,
  parts,
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    function grid(anchor: string, digest: string, figureDigest: string) {
      const found = tables.filter((t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest);
      if (found.length !== 1) throw new Error('Review table ' + anchor);
      return found[0].rows;
    }

    const main = grid('S5.T3', '27bf6405b1d2b9f0d21c', '65aa072ba0380a11eb39');
    const bySuite = [
      grid('A2.T10', '42ac061d55ed82b72678', 'cadc76abf747e44e89ef'),
      grid('A2.T11', '1a776af8522939d13fa3', '79c489b0b7ecf92214d5'),
    ];
    const summaries = [
      grid('A5.T14', 'eba7d3bcaa930a4a5967', 'ab8df918bf5fb8d0be74'),
      grid('A5.T15', '4dfd8a62b1d3b9f3dc4e', '56c9f61d8716d451aea2'),
    ];
    const gains = [
      grid('A5.T16', 'aa9c96a121d0f079ba3b', '230c36b8cad9738b80e4'),
      grid('A5.T17', '002429a8620fe2dd7968', '06d5e39092be745cf629'),
      grid('A5.T18', '52855716c790cf71a463', '01e185d5f03a85c43044'),
      grid('A5.T19', 'fd2ae983aa4f192e5e54', 'c06870553e1881c0be92'),
      grid('A5.T20', '438be0704973a17baa5d', 'd45ec6956a8a3e0e1857'),
    ];
    const subset = grid('A4.T13', '37417ec6451c5e5647ae', '9f5c0308bf6ea6101587');
    // The appendix order is fixed by the five model-specific table captions.
    const models = ['OpenVLA-OFT', 'π 0.5', 'InternVLA-A1.5', 'NORA-1.5', 'X-VLA'];
    const signed = (s: string) => {
      const value = s.replace(/\s/g, '');
      if (!/^[+-]\d+\.\d+$/.test(value)) throw new Error('Review gain in appendix');
      return Number(value);
    };
    for (const [run, b] of config.blocks.entries()) {
      const split = bySuite[run];
      for (const [i, index] of b.rows.entries()) {
        const model = main[index][0];
        const blockStart = 1 + 8 * i;
        const found = rows.filter((r) => r.model === b.names?.[index]);
        const m = found[0]?.metrics;
        if (model !== models[i] || split[blockStart][0] !== model || found.length !== 1 || !m)
          throw new Error('Review appendix model or tuning mode');
        const comparison = summaries[run][i + 1];
        if (comparison[0] !== model) throw new Error('Review model in the summary table');
        for (const [j, key] of ['targetGain', 'otherGain', 'worstGain', 'totalGain'].entries()) {
          const band = comparison[j + 1].replace(/\s/g, '').match(/^([+-]\d+\.\d+)\[([+-]\d+\.\d+),([+-]\d+\.\d+)\]$/);
          if (!band || +band[2] > +band[1] || +band[3] < +band[1] || m[key] !== signed(band[1]))
            throw new Error('Review summary gain interval');
          m[key + 'Low'] = signed(band[2]);
          m[key + 'High'] = signed(band[3]);
        }
        for (const [h, [key, name]] of dimensions.entries()) {
          const paired = split[blockStart + 1 + h];
          const change = gains[i][1 + h];
          if (paired[0] !== name || change[0] !== name) throw new Error('Review evaluation dimension');
          for (const [j, [s, suite]] of suites.entries()) {
            const field = paired[1 + j].match(/^(\d+\.\d+)\s*\/\s*(\d+\.\d+)$/);
            if (!field || split[0][j + 1] !== suite || +field[1] > 100 || +field[2] > 100)
              throw new Error('Review suite success rates');
            m[key + s + 'Base'] = Number(field[1]);
            m[key + s + 'Tuned'] = Number(field[2]);
          }
          // Signed gains and bounds refer to the paired change. The score is a success rate.
          const band = change[run + 1].replace(/\s/g, '').match(/^([+-]\d+\.\d+)\[([+-]\d+\.\d+),([+-]\d+\.\d+)\]$/);
          if (!band || +band[2] > +band[1] || +band[3] < +band[1]) throw new Error('Review paired change interval');
          m[key + 'Gain'] = signed(band[1]);
          m[key + 'GainLow'] = signed(band[2]);
          m[key + 'GainHigh'] = signed(band[3]);
        }
        const target = run === 0 ? 'cameraView' : 'sensorNoise';
        if (
          m[target + 'AllTuned'] !== m.target ||
          m[target + 'AllBase'] !== m.baseTarget ||
          m[target + 'Gain'] !== m.targetGain ||
          m[target + 'GainLow'] !== m.targetGainLow ||
          m[target + 'GainHigh'] !== m.targetGainHigh
        )
          throw new Error('Target changed between Tables 3 and 10–20');
        if (run !== 0 || (model !== 'OpenVLA-OFT' && model !== 'X-VLA')) continue;
        for (const seed of ['42', '43', '44']) {
          const sample = subset.filter((r) => r[0] === model && r[1] === seed);
          if (sample.length !== 1) throw new Error('Review Table 13 sensitivity subset');
          for (const [j, key] of ['Target', 'Off', 'Overall'].entries())
            m['seed' + seed + key] = signed(sample[0][j + 2]);
        }
      }
    }

    return rows;
  },
} satisfies Leaderboard;
