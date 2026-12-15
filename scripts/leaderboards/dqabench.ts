// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'dqabench',
  paper: '2409.04475',
  terms: 'Results from Table 5, Table 6 of arXiv:2409.04475. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 5 reports the average win rate on a 0 to 1 scale over all three database question types. Each translated version has two GPT-3.5-Turbo comparison settings. Table 6 gives separate routing comparisons.',
  parts: {
    dBGeneral: { name: 'DB general', unit: 'score', better: 'higher' },
    productSpecific: { name: 'Product-specific', unit: 'score', better: 'higher' },
    instanceSpecific: { name: 'Instance-specific', unit: 'score', better: 'higher' },
  },
  stats: {
    productSpecificWinRateOverUnroutedModel: {
      name: 'Product-specific win rate over unrouted model',
      unit: 'score',
      better: 'higher',
    },
    instanceSpecificWinRateOverUnroutedModel: {
      name: 'Instance-specific win rate over unrouted model',
      unit: 'score',
      better: 'higher',
    },
    dBGeneralChange: { name: 'DB general change', unit: 'score', better: 'higher' },
    productSpecificChange: { name: 'Product-specific change', unit: 'score', better: 'higher' },
    instanceSpecificChange: { name: 'Instance-specific change', unit: 'score', better: 'higher' },
    averageChange: { name: 'Average change', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 9,
      figureDigest: '9816bffbe6d180473516',
      names: {
        '3': 'GPT-4-0125-preview',
        '4': 'GPT-3.5-turbo-0125',
        '5': 'GLM-3-Turbo',
        '6': 'Llama3-8B-Instruct',
        '7': 'Llama2-13B-Chat',
        '8': 'Yuan2-2B-Februa',
        '9': 'Baichuan2-13B-Chat',
      },
      setting: 'Chinese vs. vanilla GPT-3.5-Turbo',
      parameterCounts: { '6': 8, '7': 13, '8': 2, '9': 13 },
      metrics: { dBGeneral: 3, productSpecific: 5, instanceSpecific: 7 },
      supplements: [
        {
          anchor: 'S6.T6',
          digest: 'a0bf02afc8a3eb4e1665',
          rows: [3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { productSpecificWinRateOverUnroutedModel: 1, instanceSpecificWinRateOverUnroutedModel: 3 },
          labels: {
            'GPT-4': 'GPT-4',
            'GPT-3.5-Turbo': 'GPT-3.5-turbo',
            'GLM-3-Turbo': 'GLM-3-turbo',
            Llama3: 'Llama3-8B-Instruct',
            Llama2: 'Llama2-13B-Chat',
            Yuan2: 'Yuan-2B',
            'Baichuan2 (vanilla)': 'Baichuan2-13B-Chat',
          },
          figureDigest: '66cde9b9435390202169',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [10, 12],
      model: 0,
      score: 9,
      figureDigest: '9816bffbe6d180473516',
      names: { '10': 'Baichuan2-13B-sft', '12': 'Baichuan2-13B-cpt-sft' },
      setting: 'Chinese vs. vanilla GPT-3.5-Turbo',
      parameterCounts: { '10': 13, '12': 13 },
      metrics: { dBGeneral: 3, productSpecific: 5, instanceSpecific: 7 },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: 'a8c6d093c5279d6330ad',
          rows: [11, 13],
          model: 0,
          metrics: { dBGeneralChange: 3, productSpecificChange: 5, instanceSpecificChange: 7, averageChange: 9 },
          labels: { 'Baichuan2-sft': 'Imp. w.r.t. vanilla', 'Baichuan2-cpt-sft': 'Imp. w.r.t. vanilla' },
          figureDigest: '9816bffbe6d180473516',
        },
        {
          anchor: 'S6.T6',
          digest: 'a0bf02afc8a3eb4e1665',
          rows: [10, 11],
          model: 0,
          metrics: { productSpecificWinRateOverUnroutedModel: 1, instanceSpecificWinRateOverUnroutedModel: 3 },
          labels: { 'Baichuan2-sft': 'Baichuan2-sft', 'Baichuan2-cpt-sft': 'Baichuan2-cpt-sft' },
          figureDigest: '66cde9b9435390202169',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 10,
      figureDigest: '9816bffbe6d180473516',
      names: {
        '3': 'GPT-4-0125-preview',
        '4': 'GPT-3.5-turbo-0125',
        '5': 'GLM-3-Turbo',
        '6': 'Llama3-8B-Instruct',
        '7': 'Llama2-13B-Chat',
        '8': 'Yuan2-2B-Februa',
        '9': 'Baichuan2-13B-Chat',
      },
      setting: 'English vs. vanilla GPT-3.5-Turbo',
      parameterCounts: { '6': 8, '7': 13, '8': 2, '9': 13 },
      metrics: { dBGeneral: 4, productSpecific: 6, instanceSpecific: 8 },
      supplements: [
        {
          anchor: 'S6.T6',
          digest: 'a0bf02afc8a3eb4e1665',
          rows: [3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { productSpecificWinRateOverUnroutedModel: 2, instanceSpecificWinRateOverUnroutedModel: 4 },
          labels: {
            'GPT-4': 'GPT-4',
            'GPT-3.5-Turbo': 'GPT-3.5-turbo',
            'GLM-3-Turbo': 'GLM-3-turbo',
            Llama3: 'Llama3-8B-Instruct',
            Llama2: 'Llama2-13B-Chat',
            Yuan2: 'Yuan-2B',
            'Baichuan2 (vanilla)': 'Baichuan2-13B-Chat',
          },
          figureDigest: '66cde9b9435390202169',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [10, 12],
      model: 0,
      score: 10,
      figureDigest: '9816bffbe6d180473516',
      names: { '10': 'Baichuan2-13B-sft', '12': 'Baichuan2-13B-cpt-sft' },
      setting: 'English vs. vanilla GPT-3.5-Turbo',
      parameterCounts: { '10': 13, '12': 13 },
      metrics: { dBGeneral: 4, productSpecific: 6, instanceSpecific: 8 },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: 'a8c6d093c5279d6330ad',
          rows: [11, 13],
          model: 0,
          metrics: { dBGeneralChange: 4, productSpecificChange: 6, instanceSpecificChange: 8, averageChange: 10 },
          labels: { 'Baichuan2-sft': 'Imp. w.r.t. vanilla', 'Baichuan2-cpt-sft': 'Imp. w.r.t. vanilla' },
          figureDigest: '9816bffbe6d180473516',
        },
        {
          anchor: 'S6.T6',
          digest: 'a0bf02afc8a3eb4e1665',
          rows: [10, 11],
          model: 0,
          metrics: { productSpecificWinRateOverUnroutedModel: 2, instanceSpecificWinRateOverUnroutedModel: 4 },
          labels: { 'Baichuan2-sft': 'Baichuan2-sft', 'Baichuan2-cpt-sft': 'Baichuan2-cpt-sft' },
          figureDigest: '66cde9b9435390202169',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [15, 17, 18, 19, 20, 21],
      model: 0,
      score: 9,
      figureDigest: '9816bffbe6d180473516',
      names: {
        '15': 'GPT-4-0125-preview',
        '17': 'GLM-3-Turbo',
        '18': 'Llama3-8B-Instruct',
        '19': 'Llama2-13B-Chat',
        '20': 'Yuan2-2B-Februa',
        '21': 'Baichuan2-13B-Chat',
      },
      setting: 'Chinese vs. GPT-3.5-Turbo testbed',
      parameterCounts: { '18': 8, '19': 13, '20': 2, '21': 13 },
      metrics: { dBGeneral: 3, productSpecific: 5, instanceSpecific: 7 },
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [22, 24],
      model: 0,
      score: 9,
      figureDigest: '9816bffbe6d180473516',
      names: { '22': 'Baichuan2-13B-sft', '24': 'Baichuan2-13B-cpt-sft' },
      setting: 'Chinese vs. GPT-3.5-Turbo testbed',
      parameterCounts: { '22': 13, '24': 13 },
      metrics: { dBGeneral: 3, productSpecific: 5, instanceSpecific: 7 },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: 'a8c6d093c5279d6330ad',
          rows: [23, 25],
          model: 0,
          metrics: { dBGeneralChange: 3, productSpecificChange: 5, instanceSpecificChange: 7, averageChange: 9 },
          labels: { 'Baichuan2-sft': 'Imp. w.r.t. vanilla', 'Baichuan2-cpt-sft': 'Imp. w.r.t. vanilla' },
          figureDigest: '9816bffbe6d180473516',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [15, 17, 18, 19, 20, 21],
      model: 0,
      score: 10,
      figureDigest: '9816bffbe6d180473516',
      names: {
        '15': 'GPT-4-0125-preview',
        '17': 'GLM-3-Turbo',
        '18': 'Llama3-8B-Instruct',
        '19': 'Llama2-13B-Chat',
        '20': 'Yuan2-2B-Februa',
        '21': 'Baichuan2-13B-Chat',
      },
      setting: 'English vs. GPT-3.5-Turbo testbed',
      parameterCounts: { '18': 8, '19': 13, '20': 2, '21': 13 },
      metrics: { dBGeneral: 4, productSpecific: 6, instanceSpecific: 8 },
    },
    {
      anchor: 'S5.T5',
      digest: 'a8c6d093c5279d6330ad',
      rows: [22, 24],
      model: 0,
      score: 10,
      figureDigest: '9816bffbe6d180473516',
      names: { '22': 'Baichuan2-13B-sft', '24': 'Baichuan2-13B-cpt-sft' },
      setting: 'English vs. GPT-3.5-Turbo testbed',
      parameterCounts: { '22': 13, '24': 13 },
      metrics: { dBGeneral: 4, productSpecific: 6, instanceSpecific: 8 },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: 'a8c6d093c5279d6330ad',
          rows: [23, 25],
          model: 0,
          metrics: { dBGeneralChange: 4, productSpecificChange: 6, instanceSpecificChange: 8, averageChange: 10 },
          labels: { 'Baichuan2-sft': 'Imp. w.r.t. vanilla', 'Baichuan2-cpt-sft': 'Imp. w.r.t. vanilla' },
          figureDigest: '9816bffbe6d180473516',
        },
      ],
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = {
  'S5.SS1.p1.1': 'e9854fd5cbb4dff608ef',
  'S5.SS1.p2.1': '664ce2f01a8643c1b686',
  'S5.SS2.p1.1': 'c40c98567fc5e2bcb90b',
};
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
