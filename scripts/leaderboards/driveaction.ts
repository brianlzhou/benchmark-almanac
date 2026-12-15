import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'driveaction',
  paper: '2506.05667',
  terms: 'Results from Tables 3–8 and 19 of arXiv:2506.05667. The paper lists CC BY 4.0.',
  headline:
    'Table 3 measures action accuracy with four information settings. Tables 4 and 5 give task scores for vision, language and action. Tables 6–8 compare two dedicated driving models. Table 19 gives a separate three-run stability study for two models in each mode.',
  parts: {
    navigationV: { name: 'Navigation V' },
    navigationL: { name: 'Navigation L' },
    navigationA: { name: 'Navigation A' },
    efficiencyV: { name: 'Efficiency V' },
    efficiencyL: { name: 'Efficiency L' },
    efficiencyA: { name: 'Efficiency A' },
    dynamicV: { name: 'Dynamic V' },
    dynamicL: { name: 'Dynamic L' },
    dynamicA: { name: 'Dynamic A' },
    staticV: { name: 'Static V' },
    staticL: { name: 'Static L' },
    staticA: { name: 'Static A' },
    roadMarkingV: { name: 'Road marking V' },
    roadMarkingL: { name: 'Road marking L' },
    roadMarkingA: { name: 'Road marking A' },
    trafficLightV: { name: 'Traffic light V' },
    trafficLightL: { name: 'Traffic light L' },
    trafficLightA: { name: 'Traffic light A' },
    signV: { name: 'Sign V' },
    signL: { name: 'Sign L' },
    signA: { name: 'Sign A' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '4a885768163f1c25e3d7',
      rows: [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14],
      model: 0,
      score: 1,
      figureDigest: 'e9ac8787f9f379ce9bdc',
      names: { '12': 'Claude 3.7 Sonnet' },
      settings: {
        '2': 'Full pipeline',
        '3': 'Full pipeline',
        '4': 'Full pipeline',
        '5': 'Full pipeline',
        '6': 'Full pipeline',
        '7': 'Full pipeline · non-thinking',
        '8': 'Full pipeline',
        '10': 'Full pipeline',
        '11': 'Full pipeline',
        '12': 'Full pipeline · thinking',
        '13': 'Full pipeline',
        '14': 'Full pipeline',
      },
      supplements: [
        {
          anchor: 'S4.T4',
          digest: 'b6c963701b2a7689eb11',
          rows: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15],
          model: 0,
          metrics: {
            navigationV: 1,
            navigationL: 2,
            navigationA: 3,
            efficiencyV: 4,
            efficiencyL: 5,
            efficiencyA: 6,
            dynamicV: 7,
            dynamicL: 8,
            dynamicA: 9,
            staticV: 10,
            staticL: 11,
            staticA: 12,
          },
          figureDigest: '08191771b15f0a8a19e8',
        },
        {
          anchor: 'S4.T5',
          digest: 'c49a888f2bb86aaabe41',
          rows: [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15],
          model: 0,
          metrics: {
            roadMarkingV: 1,
            roadMarkingL: 2,
            roadMarkingA: 3,
            trafficLightV: 4,
            trafficLightL: 5,
            trafficLightA: 6,
            signV: 7,
            signL: 8,
            signA: 9,
          },
          figureDigest: '202139d6c7ff171ea977',
        },
      ],
    },
    {
      anchor: 'S4.T3',
      digest: '4a885768163f1c25e3d7',
      rows: [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14],
      model: 0,
      score: 2,
      figureDigest: 'e9ac8787f9f379ce9bdc',
      names: { '12': 'Claude 3.7 Sonnet' },
      settings: {
        '2': 'Vision only',
        '3': 'Vision only',
        '4': 'Vision only',
        '5': 'Vision only',
        '6': 'Vision only',
        '7': 'Vision only · non-thinking',
        '8': 'Vision only',
        '10': 'Vision only',
        '11': 'Vision only',
        '12': 'Vision only · thinking',
        '13': 'Vision only',
        '14': 'Vision only',
      },
    },
    {
      anchor: 'S4.T3',
      digest: '4a885768163f1c25e3d7',
      rows: [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14],
      model: 0,
      score: 3,
      figureDigest: 'e9ac8787f9f379ce9bdc',
      names: { '12': 'Claude 3.7 Sonnet' },
      settings: {
        '2': 'Language only',
        '3': 'Language only',
        '4': 'Language only',
        '5': 'Language only',
        '6': 'Language only',
        '7': 'Language only · non-thinking',
        '8': 'Language only',
        '10': 'Language only',
        '11': 'Language only',
        '12': 'Language only · thinking',
        '13': 'Language only',
        '14': 'Language only',
      },
    },
    {
      anchor: 'S4.T3',
      digest: '4a885768163f1c25e3d7',
      rows: [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14],
      model: 0,
      score: 4,
      figureDigest: 'e9ac8787f9f379ce9bdc',
      names: { '12': 'Claude 3.7 Sonnet' },
      settings: {
        '2': 'Uninformed',
        '3': 'Uninformed',
        '4': 'Uninformed',
        '5': 'Uninformed',
        '6': 'Uninformed',
        '7': 'Uninformed · non-thinking',
        '8': 'Uninformed',
        '10': 'Uninformed',
        '11': 'Uninformed',
        '12': 'Uninformed · thinking',
        '13': 'Uninformed',
        '14': 'Uninformed',
      },
    },
    {
      anchor: 'S4.T6',
      digest: '4df7142502ba55dae596',
      rows: [1, 2],
      model: 0,
      score: 6,
      figureDigest: '5dd3469a64bfe33e8fb5',
      transpose: true,
      names: { '1': 'DriveAction non-MOE 0.5B', '2': 'DriveAction MOE 8 × 0.4B' },
      setting: 'Driving model comparison',
      supplements: [
        {
          anchor: 'S4.T7',
          digest: '0b199d32a843e4e33c1a',
          rows: [2, 3],
          model: 0,
          metrics: {
            navigationV: 1,
            navigationL: 2,
            navigationA: 3,
            efficiencyV: 4,
            efficiencyL: 5,
            efficiencyA: 6,
            dynamicV: 7,
            dynamicL: 8,
            dynamicA: 9,
            staticV: 10,
            staticL: 11,
            staticA: 12,
          },
          figureDigest: 'ba9f99503af853816cda',
        },
        {
          anchor: 'S4.T8',
          digest: '560ff7caef37bbf0500e',
          rows: [2, 3],
          model: 0,
          metrics: {
            roadMarkingV: 1,
            roadMarkingL: 2,
            roadMarkingA: 3,
            trafficLightV: 4,
            trafficLightL: 5,
            trafficLightA: 6,
            signV: 7,
            signL: 8,
            signA: 9,
          },
          figureDigest: '2a705d69bc624d479852',
        },
      ],
      parameterCounts: { '1': 0.5 },
    },
  ],
  stats: {
    stabilityRun1: { name: 'Stability study · Run 1', unit: '%', better: 'higher' },
    stabilityRun2: { name: 'Stability study · Run 2', unit: '%', better: 'higher' },
    stabilityRun3: { name: 'Stability study · Run 3', unit: '%', better: 'higher' },
    stabilityMean: { name: 'Stability study · Mean accuracy', unit: '%', better: 'higher' },
    stabilitySD: {
      name: 'Stability study · Standard deviation',
      unit: '%',
      better: 'lower',
      note: 'Standard deviation of the three Table 19 runs.',
    },
    moeChange: { name: 'MOE change from non-MOE (percentage points)', unit: 'score', better: 'higher' },
  },
};
const paper = publishedArxiv(config);

export default {
  ...paper,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    function grid(anchor: string, digest: string, figureDigest: string) {
      const found = tables.filter((t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest);
      if (found.length !== 1) throw new Error('Review table ' + anchor);
      return found[0].rows;
    }

    const study = grid('A3.T19', '2da83e9ccd121df3613e', 'bb13ea76dad63a3c0891');
    const main = grid('S4.T3', '4a885768163f1c25e3d7', 'e9ac8787f9f379ce9bdc');
    const settings = new Map([
      ['V-L-A', 'Full pipeline'],
      ['V-A', 'Vision only'],
      ['L-A', 'Language only'],
      ['A', 'Uninformed'],
    ]);
    const seen = new Set<LeaderboardRow>();
    for (const [start, index] of [
      [1, 5],
      [5, 14],
    ]) {
      // The second through fourth model cells are empty continuations of each block.
      const label = study[start][0];
      const model = rows[config.blocks[0].rows.indexOf(index)]?.model;
      if (!label || label !== main[index][0]) throw new Error('Review Table 19 model');
      for (let offset = 0; offset < 4; offset++) {
        const [name, mode, first, second, third, summary] = study[start + offset];
        const setting = settings.get(mode);
        const match = rows.filter((r) => r.model === model && r.setting === setting);
        const row = match[0];
        const values = summary.match(/^(\d+\.\d+)\s*±\s*(\d+\.\d+)$/);
        if (
          !values ||
          (offset && name) ||
          !setting ||
          main[0][offset + 1] !== mode ||
          match.length !== 1 ||
          seen.has(row) ||
          ![first, second, third].every((s) => /^\d+\.\d+$/.test(s))
        )
          throw new Error('Review Table 19 series');
        seen.add(row);
        Object.assign((row.metrics ??= {}), {
          stabilityRun1: Number(first),
          stabilityRun2: Number(second),
          stabilityRun3: Number(third),
          stabilityMean: Number(values[1]),
          stabilitySD: Number(values[2]),
        });
      }
    }
    const comparison = grid('S4.T6', '4df7142502ba55dae596', '5dd3469a64bfe33e8fb5')[6];
    const moe = rows.filter((r) => r.model === config.blocks[4].names?.[2] && r.setting === 'Driving model comparison');
    if (
      comparison[0] !== 'DriveAction' ||
      moe.length !== 1 ||
      moe[0].score !== Number(comparison[2]) ||
      !/^\+\s*\d+\.\d+$/.test(comparison[3])
    )
      throw new Error('Review MOE comparison');
    (moe[0].metrics ??= {}).moeChange = Number(comparison[3].replace(/\s/g, ''));

    return rows;
  },
} satisfies Leaderboard;
