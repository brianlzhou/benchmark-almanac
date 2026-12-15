// The source prints a percent sign on both sides of each ± symbol.
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedTables } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'okgqa',
  paper: '2410.08085',
  terms: 'Results from Table 2, Table 5 of arXiv:2410.08085. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Tables 2 and 5 report FActScore, the percentage of extracted atomic facts supported by the reference source. SAFE and four G-Eval scores use the same runs. The paper also gives ± values without specifying the interval type.',
  stats: {
    contextRelevance: { name: 'Context Relevance', unit: '%', better: 'higher' },
    comprehensiveness: { name: 'Comprehensiveness', unit: '%', better: 'higher' },
    correctness: { name: 'Correctness', unit: '%', better: 'higher' },
    empowerment: { name: 'Empowerment', unit: '%', better: 'higher' },
    sAFE: { name: 'SAFE', unit: '%', better: 'higher' },
    contextRelevanceSpread: { name: 'Context Relevance reported ±', unit: '%' },
    comprehensivenessSpread: { name: 'Comprehensiveness reported ±', unit: '%' },
    correctnessSpread: { name: 'Correctness reported ±', unit: '%' },
    empowermentSpread: { name: 'Empowerment reported ±', unit: '%' },
    sAFESpread: { name: 'SAFE reported ±', unit: '%' },
    fActScoreSpread: { name: 'FActScore reported ±', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [3, 4, 5, 6, 7],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '3': 'GPT-4o (snapshot unspecified)',
        '4': 'GPT-4o-mini (snapshot unspecified)',
        '5': 'llama-3.1-8b-instruct',
        '6': 'mistral-7B-Instruct-v0.3',
        '7': 'gemma-2-9b-it',
      },
      settings: { '3': 'Zero-shot', '4': 'Zero-shot', '5': 'Zero-shot', '6': 'Zero-shot', '7': 'Zero-shot' },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [9, 10, 11, 12, 13],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '9': 'GPT-4o (snapshot unspecified)',
        '10': 'GPT-4o-mini (snapshot unspecified)',
        '11': 'llama-3.1-8b-instruct',
        '12': 'mistral-7B-Instruct-v0.3',
        '13': 'gemma-2-9b-it',
      },
      settings: { '9': 'Four-shot', '10': 'Four-shot', '11': 'Four-shot', '12': 'Four-shot', '13': 'Four-shot' },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [15, 16],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: { '15': 'GPT-4o (snapshot unspecified)', '16': 'GPT-4o-mini (snapshot unspecified)' },
      settings: { '15': 'Wikipedia, IRCoT', '16': 'Wikipedia, IRCoT' },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [18, 19, 20, 21, 22],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '18': 'GPT-4o (snapshot unspecified)',
        '19': 'GPT-4o (snapshot unspecified)',
        '20': 'llama-3.1-8b-instruct',
        '21': 'mistral-7B-Instruct-v0.3',
        '22': 'gemma-2-9b-it',
      },
      settings: {
        '18': 'No retrieval, CoT',
        '19': 'No retrieval, CoT+SC',
        '20': 'No retrieval, CoT+SC',
        '21': 'No retrieval, CoT+SC',
        '22': 'No retrieval, CoT+SC',
      },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [24, 25, 26, 27, 28, 29],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '24': 'GPT-4o (snapshot unspecified)',
        '25': 'GPT-4o-mini (snapshot unspecified)',
        '26': 'llama-3.1-8b-instruct',
        '27': 'mistral-7B-Instruct-v0.3',
        '28': 'gemma-2-9b-it',
        '29': 'GPT-4o (snapshot unspecified)',
      },
      settings: {
        '24': 'KG triplets',
        '25': 'KG triplets',
        '26': 'KG triplets',
        '27': 'KG triplets',
        '28': 'KG triplets',
        '29': 'KG triplets, CoT+SC',
      },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [31, 32, 33, 34, 35, 36],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '31': 'GPT-4o (snapshot unspecified)',
        '32': 'GPT-4o-mini (snapshot unspecified)',
        '33': 'llama-3.1-8b-instruct',
        '34': 'mistral-7B-Instruct-v0.3',
        '35': 'gemma-2-9b-it',
        '36': 'GPT-4o (snapshot unspecified)',
      },
      settings: {
        '31': 'KG paths',
        '32': 'KG paths',
        '33': 'KG paths',
        '34': 'KG paths',
        '35': 'KG paths',
        '36': 'KG paths, CoT+SC',
      },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: '78ada5120b0e150a351e',
      rows: [38, 39, 40, 41, 42, 43],
      model: 0,
      score: 6,
      figureDigest: '584f596f09527aed125c',
      names: {
        '38': 'GPT-4o (snapshot unspecified)',
        '39': 'GPT-4o-mini (snapshot unspecified)',
        '40': 'llama-3.1-8b-instruct',
        '41': 'mistral-7B-Instruct-v0.3',
        '42': 'gemma-2-9b-it',
        '43': 'GPT-4o (snapshot unspecified)',
      },
      settings: {
        '38': 'KG subgraphs',
        '39': 'KG subgraphs',
        '40': 'KG subgraphs',
        '41': 'KG subgraphs',
        '42': 'KG subgraphs',
        '43': 'KG subgraphs, CoT+SC',
      },
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
    {
      anchor: 'A1.T5',
      digest: 'cdcffeb0689107e153c4',
      rows: [2],
      model: 0,
      score: 6,
      figureDigest: '6dc5923efb267a4c10e3',
      names: { '2': 'GPT-4o-mini (snapshot unspecified)' },
      setting: 'KG subgraphs, multilingual context',
      metrics: { contextRelevance: 1, comprehensiveness: 2, correctness: 3, empowerment: 4, sAFE: 5 },
    },
  ],
};
const board = publishedArxiv(config);

function read(cell: string) {
  const m = cell.match(/^(\d+\.\d+) *% ± (\d+\.\d+) *%$/);
  if (!m) throw new Error('Expected a percentage with reported uncertainty');
  return [Number(m[1]), Number(m[2])];
}
const keys = ['contextRelevance', 'comprehensiveness', 'correctness', 'empowerment', 'sAFE', 'fActScore'];
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const grids = publishedTables(html);
  return config.blocks.flatMap((block) => {
    const hits = grids.filter(
      (g) => g.anchor === block.anchor && g.digest === block.digest && g.figureDigest === block.figureDigest,
    );
    if (hits.length !== 1) throw new Error('Paper table changed or absent: ' + block.anchor);
    return block.rows.map((j) => {
      const src = hits[0].rows[j];
      const model = block.names?.[j];
      const setting = block.settings?.[j] ?? block.setting;
      if (!model || typeof setting !== 'string' || !setting || src.length !== 7) throw new Error('Unexpected OKGQA setting');
      const metrics: Record<string, number> = {};
      const score = read(src[6])[0];
      for (const [i, k] of keys.entries()) {
        const [x, s] = read(src[i + 1]);
        if (i < 5) metrics[k] = x;
        metrics[k + 'Spread'] = s;
      }
      return { model, score, setting, metrics };
    });
  });
};
export default board;
