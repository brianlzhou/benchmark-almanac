// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'prograph',
  paper: '2409.19667',
  terms:
    'Results from Table 7, Table 9, Table 11, Table 8, Table 10, Table 12 of arXiv:2409.19667. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 7 and 8 report overall accuracy on 512 graph problems for each retrieval or training setting. Pass rate measures successful execution. Tables 9 to 12 split scores by answer type and difficulty.',
  parts: {
    graphTheory: { name: 'Graph theory', unit: '%', better: 'higher', group: 'Task' },
    graphStatisticalLearning: { name: 'Graph statistical learning', unit: '%', better: 'higher', group: 'Task' },
    graphEmbedding: { name: 'Graph embedding', unit: '%', better: 'higher', group: 'Task' },
    trueOrFalse: { name: 'True or false', unit: '%', better: 'higher', group: 'Answer type' },
    drawing: { name: 'Drawing', unit: '%', better: 'higher', group: 'Answer type' },
    calculation: { name: 'Calculation', unit: '%', better: 'higher', group: 'Answer type' },
    hybrid: { name: 'Hybrid', unit: '%', better: 'higher', group: 'Answer type' },
    easy: { name: 'Easy', unit: '%', better: 'higher', group: 'Difficulty' },
    hard: { name: 'Hard', unit: '%', better: 'higher', group: 'Difficulty' },
  },
  stats: {
    graphTheoryPassRate: { name: 'Graph theory pass rate', unit: '%', better: 'higher' },
    graphStatisticalLearningPassRate: { name: 'Graph statistical learning pass rate', unit: '%', better: 'higher' },
    graphEmbeddingPassRate: { name: 'Graph embedding pass rate', unit: '%', better: 'higher' },
    overallPassRate: { name: 'Overall pass rate', unit: '%', better: 'higher' },
    trueOrFalsePassRate: { name: 'True or false pass rate', unit: '%', better: 'higher' },
    drawingPassRate: { name: 'Drawing pass rate', unit: '%', better: 'higher' },
    calculationPassRate: { name: 'Calculation pass rate', unit: '%', better: 'higher' },
    hybridPassRate: { name: 'Hybrid pass rate', unit: '%', better: 'higher' },
    easyPassRate: { name: 'Easy pass rate', unit: '%', better: 'higher' },
    hardPassRate: { name: 'Hard pass rate', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'A7.T7',
      digest: '6c604d143b79705071a9',
      rows: [
        2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
        33,
      ],
      model: 0,
      score: 9,
      figureDigest: '2649a4df809380479a76',
      names: {},
      setting: 1,
      openWeights: false,
      metrics: {
        graphTheory: 3,
        graphStatisticalLearning: 5,
        graphEmbedding: 7,
        graphTheoryPassRate: 2,
        graphStatisticalLearningPassRate: 4,
        graphEmbeddingPassRate: 6,
        overallPassRate: 8,
      },
      supplements: [
        {
          anchor: 'A7.T9',
          digest: '7ce9022896bcae7e0517',
          rows: [
            2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
            32, 33,
          ],
          model: 0,
          metrics: {
            trueOrFalse: 3,
            drawing: 5,
            calculation: 7,
            hybrid: 9,
            trueOrFalsePassRate: 2,
            drawingPassRate: 4,
            calculationPassRate: 6,
            hybridPassRate: 8,
          },
          figureDigest: '3d49dbb0df8eaf503384',
        },
        {
          anchor: 'A7.T11',
          digest: '56fa2d11f148abff41db',
          rows: [
            2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
            32, 33,
          ],
          model: 0,
          metrics: { easy: 3, hard: 5, easyPassRate: 2, hardPassRate: 4 },
          figureDigest: 'fcbf7c18cd68282566c0',
        },
      ],
    },
    {
      anchor: 'A7.T8',
      digest: '7aa78e47f1c4acdbc141',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 9,
      figureDigest: '0a4018261f82c83f228f',
      names: {
        '2': 'Llama-3-8B-Instruct',
        '3': 'Llama-3-8B-Instruct (ProGraph fine-tuning)',
        '4': 'Llama-3-8B-Instruct (ProGraph fine-tuning)',
        '5': 'Llama-3-8B-Instruct (ProGraph fine-tuning)',
        '6': 'Llama-3-8B-Instruct (ProGraph fine-tuning)',
        '7': 'Llama-3-8B-Instruct (ProGraph fine-tuning)',
        '8': 'Deepseek-Coder-7B-instruct',
        '9': 'Deepseek-Coder-7B-instruct (ProGraph fine-tuning)',
        '10': 'Deepseek-Coder-7B-instruct (ProGraph fine-tuning)',
        '11': 'Deepseek-Coder-7B-instruct (ProGraph fine-tuning)',
        '12': 'Deepseek-Coder-7B-instruct (ProGraph fine-tuning)',
        '13': 'Deepseek-Coder-7B-instruct (ProGraph fine-tuning)',
      },
      setting: 1,
      openWeights: true,
      metrics: {
        graphTheory: 3,
        graphStatisticalLearning: 5,
        graphEmbedding: 7,
        graphTheoryPassRate: 2,
        graphStatisticalLearningPassRate: 4,
        graphEmbeddingPassRate: 6,
        overallPassRate: 8,
      },
      supplements: [
        {
          anchor: 'A7.T10',
          digest: '61598e164ca5e9aea79f',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
          model: 0,
          metrics: {
            trueOrFalse: 3,
            drawing: 5,
            calculation: 7,
            hybrid: 9,
            trueOrFalsePassRate: 2,
            drawingPassRate: 4,
            calculationPassRate: 6,
            hybridPassRate: 8,
          },
          figureDigest: '5dc30aa784d1bd852d1a',
        },
        {
          anchor: 'A7.T12',
          digest: '752a265416c0847bae8e',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
          model: 0,
          metrics: { easy: 3, hard: 5, easyPassRate: 2, hardPassRate: 4 },
          figureDigest: 'b8d1b64406481c7ec395',
        },
      ],
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S4.SS2.p2.1': '152f4d110cc7fef2cd3f', 'S4.SS2.p3.1': 'c91ba8f6cb952e834f30' };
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
