// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'evochart-qa',
  paper: '2409.01577',
  terms: 'Results from Table 2, Table 4 of arXiv:2409.01577. The paper lists CC BY 4.0.',
  headline:
    'Table 2 gives overall accuracy on 1,250 questions under the strict and flexible grading rules. The breakdown covers direct and complex questions across four chart types. Table 4 adds three ablation settings.',
  aliases: { 'QwenVL-Chat-7B': 'qwen-vl-chat', 'LlaVa1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b' },
  parts: {
    lineDirect: { name: 'Line direct', unit: '%', better: 'higher', group: 'Line' },
    lineComplex: { name: 'Line complex', unit: '%', better: 'higher', group: 'Line' },
    lineAll: { name: 'Line all', unit: '%', better: 'higher', group: 'Line' },
    barDirect: { name: 'Bar direct', unit: '%', better: 'higher', group: 'Bar' },
    barComplex: { name: 'Bar complex', unit: '%', better: 'higher', group: 'Bar' },
    barAll: { name: 'Bar all', unit: '%', better: 'higher', group: 'Bar' },
    pieDirect: { name: 'Pie direct', unit: '%', better: 'higher', group: 'Pie' },
    pieComplex: { name: 'Pie complex', unit: '%', better: 'higher', group: 'Pie' },
    pieAll: { name: 'Pie all', unit: '%', better: 'higher', group: 'Pie' },
    scatterDirect: { name: 'Scatter direct', unit: '%', better: 'higher', group: 'Scatter' },
    scatterComplex: { name: 'Scatter complex', unit: '%', better: 'higher', group: 'Scatter' },
    scatterAll: { name: 'Scatter all', unit: '%', better: 'higher', group: 'Scatter' },
    direct: { name: 'Direct', unit: '%', better: 'higher', group: 'Question type' },
    complex: { name: 'Complex', unit: '%', better: 'higher', group: 'Question type' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '57e19254a576aeb5f7c6',
      rows: [3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25],
      model: 0,
      score: 15,
      figureDigest: '6fd09d7a365090ea932b',
      names: { '14': 'Llama3-Llava-Next-8B' },
      settings: { '25': 'With refinement, stage 3' },
      weightRows: {
        '3': false,
        '4': false,
        '5': false,
        '6': false,
        '7': false,
        '8': false,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '16': true,
        '17': true,
        '19': true,
        '20': true,
        '21': true,
        '22': true,
        '23': true,
        '24': true,
      },
      metrics: {
        lineDirect: 1,
        lineComplex: 2,
        lineAll: 3,
        barDirect: 4,
        barComplex: 5,
        barAll: 6,
        pieDirect: 7,
        pieComplex: 8,
        pieAll: 9,
        scatterDirect: 10,
        scatterComplex: 11,
        scatterAll: 12,
        direct: 13,
        complex: 14,
      },
    },
    {
      anchor: 'S6.T4',
      digest: 'aeb59aa43da946aa84c2',
      rows: [1, 2, 4],
      model: 0,
      score: 5,
      figureDigest: 'e06c4b9ac125294ac56b',
      names: { '1': 'EvoChart-4B', '2': 'EvoChart-4B', '4': 'EvoChart-4B' },
      settings: { '1': 'With refinement, stage 1', '2': 'With refinement, stage 2', '4': 'Without refinement, stage 3' },
      metrics: { lineAll: 1, barAll: 2, pieAll: 3, scatterAll: 4 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S5.SS1.p2.1': 'b4309835e6a19e03fa9a' };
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
