import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

const paper = publishedArxiv({
  benchmark: 'elv-halluc',
  paper: '2508.21496',
  terms: 'Results from Table 2, Table 3, Table 4 of arXiv:2508.21496. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 gives the signed semantic aggregation hallucination (SAH) ratio. Lower is better. Gemini 2.5 Flash helped generate the captions, which can bias its result. Tables 3 and 4 evaluate positional encoding and preference training.',
  stats: {
    accuracy: { name: 'Average accuracy', unit: '%', better: 'higher' },
    difference: { name: 'Average accuracy gap', unit: '%', better: 'lower' },
    backboneParams: { name: 'Language backbone parameters', unit: 'billions' },
    aspect0v0: { name: 'Visual details in-video accuracy', unit: '%', better: 'higher' },
    aspect0v1: { name: 'Visual details out-of-video accuracy', unit: '%', better: 'higher' },
    aspect0v2: { name: 'Visual details accuracy gap', unit: '%', better: 'lower' },
    aspect1v0: { name: 'Object in-video accuracy', unit: '%', better: 'higher' },
    aspect1v1: { name: 'Object out-of-video accuracy', unit: '%', better: 'higher' },
    aspect1v2: { name: 'Object accuracy gap', unit: '%', better: 'lower' },
    aspect2v0: { name: 'Action in-video accuracy', unit: '%', better: 'higher' },
    aspect2v1: { name: 'Action out-of-video accuracy', unit: '%', better: 'higher' },
    aspect2v2: { name: 'Action accuracy gap', unit: '%', better: 'lower' },
    aspect3v0: { name: 'Declarative content in-video accuracy', unit: '%', better: 'higher' },
    aspect3v1: { name: 'Declarative content out-of-video accuracy', unit: '%', better: 'higher' },
    aspect3v2: { name: 'Declarative content accuracy gap', unit: '%', better: 'lower' },
    inAcc: { name: 'In-video accuracy', unit: '%', better: 'higher' },
    outAcc: { name: 'Out-of-video accuracy', unit: '%', better: 'higher' },
    dpoRelative: { name: 'Relative change in SAH from the DPO control', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'Sx4.T2',
      digest: '4d2fc145323d83916c77',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19],
      model: 0,
      score: 16,
      figureDigest: '8be57128ef958e42bb58',
      names: {
        '6': 'Qwen2.5VL-3B (variant unspecified)',
        '10': 'Qwen2.5VL-7b (variant unspecified)',
        '13': 'Qwen2.5VL-32B (variant unspecified)',
        '15': 'Qwen2.5VL-72B (variant unspecified)',
        '18': 'GPT-4o (snapshot unspecified)',
        '19': 'Gemini 2.5 Flash (snapshot unspecified)',
      },
      setting: 'Main evaluation',
      weightRows: {
        '3': true,
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '16': true,
        '18': false,
        '19': false,
      },
      parameterCounts: {
        '3': 1.0,
        '4': 2.0,
        '5': 2.2,
        '6': 3.0,
        '7': 7.0,
        '8': 7.0,
        '9': 7.0,
        '10': 7.0,
        '11': 8.0,
        '12': 14.0,
        '13': 32.0,
        '14': 38.0,
        '15': 72.0,
        '16': 78.0,
      },
      metrics: {
        accuracy: 14,
        difference: 15,
        backboneParams: [1, 1, 'billions'],
        aspect0v0: 2,
        aspect0v1: 3,
        aspect0v2: 4,
        aspect1v0: 5,
        aspect1v1: 6,
        aspect1v2: 7,
        aspect2v0: 8,
        aspect2v1: 9,
        aspect2v2: 10,
        aspect3v0: 11,
        aspect3v1: 12,
        aspect3v2: 13,
      },
    },
    {
      anchor: 'Sx5.T3',
      digest: 'cf6e77c6224884451f4d',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 3,
      figureDigest: '25bafaf572a549db1ed5',
      names: {
        '1': 'Qwen2-VL (checkpoint unspecified)',
        '2': 'Qwen2-VL (checkpoint unspecified)',
        '3': 'Qwen2-VL (checkpoint unspecified)',
        '4': 'Qwen2-VL (checkpoint unspecified)',
      },
      settings: { '1': 'vanillarope', '2': 'tad_rope', '3': 'mrope', '4': 'videorope' },
      metrics: { inAcc: 1, outAcc: 2 },
    },
    {
      anchor: 'Sx5.T4',
      digest: 'a96e167e0d5488978387',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 2,
      figureDigest: '4e56b3f5a1928dff5425',
      names: {
        '2': 'Qwen2.5VL-7b (variant unspecified)',
        '3': 'Qwen2.5-VL-7B (ELV-Halluc DPO)',
        '4': 'Qwen2.5-VL-7B (ELV-Halluc DPO)',
        '5': 'Qwen2.5-VL-7B (ELV-Halluc DPO)',
      },
      settings: { '2': 'DPO control', '3': 'In-video 4K', '4': 'Out-of-video 4K', '5': 'Together 8K' },
      parameterCounts: { '2': 7, '3': 7, '4': 7, '5': 7 },
      metrics: { accuracy: 1 },
    },
  ],
});

// Table 4 prints signed changes such as (-27.7%). The shared parser reads the
// score, while its figure and grid hashes also pin each parenthesized change.
const changes = [
  { model: 'Qwen2.5-VL-7B (ELV-Halluc DPO)', setting: 'In-video 4K', score: 6.0, value: -27.7 },
  { model: 'Qwen2.5-VL-7B (ELV-Halluc DPO)', setting: 'Out-of-video 4K', score: 8.6, value: 3.6 },
  { model: 'Qwen2.5-VL-7B (ELV-Halluc DPO)', setting: 'Together 8K', score: 8.4, value: 1.2 },
];
export default {
  ...paper,
  async fetch() {
    const rows = await paper.fetch();
    for (const change of changes) {
      const matches = rows.filter(
        (row) => row.model === change.model && row.setting === change.setting && row.score === change.score,
      );
      if (matches.length !== 1) throw new Error('ELV-Halluc Table 4 change does not have one matching score');
      const row = matches[0];
      row.metrics = { ...row.metrics, dpoRelative: change.value };
    }
    return rows;
  },
};
