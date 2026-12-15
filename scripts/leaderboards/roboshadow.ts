import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'roboshadow',
  paper: '2612.09980',
  terms: 'Results from Tables 3, 4, 6, 14 and 16 of arXiv:2612.09980. The paper lists CC BY 4.0.',
  headline:
    'Table 4 reports the overall success rate on 51 RS-Exam tasks. Policy models use task-specific fine-tuning. Vision-language models run zero-shot with the effort settings in Table 3.',
  parts: {
    precision: { name: 'Precision' },
    dynamic: { name: 'Dynamic' },
    semantics: { name: 'Semantics' },
    memory: { name: 'Memory' },
    tools: { name: 'Tools and deformable objects' },
    level1: { name: 'Level 1', group: 'Level', unit: '%', better: 'higher', note: 'Success rate across 17 tasks.' },
    level2: { name: 'Level 2', group: 'Level', unit: '%', better: 'higher', note: 'Success rate across 17 tasks.' },
    level3: { name: 'Level 3', group: 'Level', unit: '%', better: 'higher', note: 'Success rate across 17 tasks.' },
  },
  stats: {
    precisionScore: { name: 'Precision partial credit', unit: 'score', better: 'higher' },
    dynamicScore: { name: 'Dynamic partial credit', unit: 'score', better: 'higher' },
    semanticsScore: { name: 'Semantics partial credit', unit: 'score', better: 'higher' },
    memoryScore: { name: 'Memory partial credit', unit: 'score', better: 'higher' },
    toolsScore: { name: 'Tools and deformable objects partial credit', unit: 'score', better: 'higher' },
    partial: { name: 'Overall partial credit', unit: 'score', better: 'higher' },
    latency: { name: 'Median latency per action chunk or model call', unit: 'seconds', better: 'lower' },
    callTime: {
      name: 'Token clock t_call',
      unit: 'seconds',
      note: 'Table 3 gives a clock parameter, distinct from Table 4 median latency.',
    },
    clockRate: { name: 'Token clock throughput', unit: 'tokens/s' },
    meanOutputPerCall: {
      name: 'Mean output tokens per call',
      unit: 'tokens',
      note: 'The token counts include reasoning.',
    },
    medianOutputPerCall: {
      name: 'Median output tokens per call',
      unit: 'tokens',
      note: 'The token counts include reasoning.',
    },
    l1Wait: { name: 'L1 share of time waiting for inference', unit: '%', better: 'lower' },
    trainingSteps: { name: 'L1 fine-tuning steps', unit: 'count' },
    trainingBatch: { name: 'L1 fine-tuning batch size', unit: 'count' },
    approximateSize: {
      name: 'Approximate policy size',
      unit: 'billions',
      note: 'Table 16 marks the size of π0.5 as approximate.',
    },
    testSeeds: { name: 'Test seeds per task', unit: 'count', note: 'Table 4 marks the specific two-seed run.' },
    level1Score: { name: 'Level 1 partial credit', unit: 'score', better: 'higher' },
    level1Stop: { name: 'Level 1 protective stop rate', unit: '%' },
    level2Score: { name: 'Level 2 partial credit', unit: 'score', better: 'higher' },
    level2Stop: { name: 'Level 2 protective stop rate', unit: '%' },
    level3Score: { name: 'Level 3 partial credit', unit: 'score', better: 'higher' },
    level3Stop: { name: 'Level 3 protective stop rate', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'f744e3e0b8bc71b91094',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 12,
      figureDigest: 'dd398e77198a6a9d8ad5',
      names: {
        '2': 'Rex-M1 Preview (RoboShadow fine-tune)',
        '3': 'Xiaomi-Robotics-1 (RoboShadow fine-tune)',
        '4': 'π 0.5 (RoboShadow fine-tune)',
        '5': 'KinRT (RoboShadow fine-tune)',
        '6': 'DM0.5 (RoboShadow fine-tune)',
        '7': 'ME-Brain-1.0 (RoboShadow fine-tune)',
        '8': 'GalaxeaVLA (G0.5) (RoboShadow fine-tune)',
        '9': 'X-VLA (RoboShadow fine-tune)',
        '10': 'InternW0- Δ (RoboShadow fine-tune)',
        '11': 'OpenWAM- α (RoboShadow fine-tune)',
        '12': 'FLUX 3 Action (RoboShadow fine-tune)',
      },
      metrics: {
        precision: 2,
        dynamic: 4,
        semantics: 6,
        memory: 8,
        tools: 10,
        precisionScore: 1,
        dynamicScore: 3,
        semanticsScore: 5,
        memoryScore: 7,
        toolsScore: 9,
        partial: 11,
        latency: 13,
      },
      supplements: [
        {
          anchor: 'A9.T14',
          digest: '2800cbddc0c2ec6613bc',
          figureDigest: '8f69c743c0135ba7bfaa',
          rows: [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14],
          model: 0,
          metrics: {
            level1Score: 1,
            level1: 2,
            level1Stop: 3,
            level2Score: 4,
            level2: 5,
            level2Stop: 6,
            level3Score: 7,
            level3: 8,
            level3Stop: 9,
          },
        },
        {
          anchor: 'A9.T16',
          digest: '0b845f7c7c09b9470f60',
          figureDigest: 'f01efc476afd474267cd',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          model: 0,
          metrics: { l1Wait: 7 },
        },
      ],
    },
    {
      anchor: 'S5.T4',
      digest: 'f744e3e0b8bc71b91094',
      rows: [13, 14, 15, 16, 17, 18, 19],
      model: 0,
      score: 12,
      figureDigest: 'dd398e77198a6a9d8ad5',
      names: { '14': 'GPT-6-Astra', '16': 'GPT-6-Astra' },
      settings: {
        '13': 'max',
        '14': 'xhigh, ultrafast',
        '15': 'max',
        '16': 'xhigh, typical',
        '17': 'max',
        '18': 'xhigh',
        '19': 'medium',
      },
      metrics: {
        precision: 2,
        dynamic: 4,
        semantics: 6,
        memory: 8,
        tools: 10,
        precisionScore: 1,
        dynamicScore: 3,
        semanticsScore: 5,
        memoryScore: 7,
        toolsScore: 9,
        partial: 11,
        latency: 13,
      },
      supplements: [
        {
          anchor: 'S5.T6',
          digest: 'fc2b3837653f1c948844',
          figureDigest: 'c57a37cf2340bc90db45',
          rows: [2, 3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: {
            level1Score: 1,
            level1: 2,
            level1Stop: 3,
            level2Score: 4,
            level2: 5,
            level2Stop: 6,
            level3Score: 7,
            level3: 8,
            level3Stop: 9,
          },
        },
        {
          anchor: 'S4.T3',
          digest: 'f19cf4d26c396df375e5',
          figureDigest: '797ef79429d4690f471c',
          rows: [1, 3, 4, 2, 5, 6, 7],
          model: 0,
          metrics: {
            callTime: [2, 1, 'seconds'],
            clockRate: 3,
            meanOutputPerCall: [4, 1, 'first'],
            medianOutputPerCall: [4, 1, 'second'],
          },
        },
      ],
    },
  ],
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const policies = reviewed('A9.T16', '0b845f7c7c09b9470f60', 'f01efc476afd474267cd');
    const main = reviewed('S5.T4', 'f744e3e0b8bc71b91094', 'dd398e77198a6a9d8ad5');

    for (const [index, r] of result.entries()) {
      const m = r.metrics;
      if (!m) throw new Error('Missing RoboShadow measures');
      const key = main[index + 2][0];
      if (index < 11) {
        const sourceRow = policies[index + 1];
        if (sourceRow[0] !== key || +sourceRow[6] !== m.latency) throw new Error('Table 16 policy mismatch');
        const size = sourceRow[2].match(/^(≈ )?(\d+(?:\.\d+)?)$/);
        const schedule = sourceRow[5].match(/^(\d+(?:\.\d+)?)k × (\d+)$/);
        if (!size || !schedule) throw new Error('Ambiguous policy configuration');
        if (size[1]) m.approximateSize = +size[2];
        else r.params = +size[2];
        m.trainingSteps = Number(schedule[1]) * 1000;
        m.trainingBatch = Number(schedule[2]);
      } else {
        const speed = main[index + 2][13].match(/ \((\d+)\)$/);
        if (!speed || +speed[1] !== m.clockRate) throw new Error('Mismatched token clock');
        // The complete Table 4 hash includes the dagger on this policy and its seed-count footnote.
        if (key === 'GPT-6.2-Astra') m.testSeeds = 2;
      }
    }

    return result;
  },
};
export default board;
