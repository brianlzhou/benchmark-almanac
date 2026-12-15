import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'stylebench',
  paper: '2509.20868',
  terms: 'Results from Tables 1 and 8 of arXiv:2509.20868. The paper lists CC BY 4.0.',
  headline:
    'Table 1 compares five fixed reasoning styles and two learned selectors using Qwen-7B-Instruct. The score is the published mean accuracy across five tasks. Fixed styles use one pass at temperature zero.',
  harnesses: 'system',
  parts: {
    aime: {
      name: 'AIME',
      unit: '%',
      better: 'higher',
      note: 'Table 8 sets an 8,192-token context and a limit of 2,048 new tokens.',
    },
    commonsenseQA: {
      name: 'CommonsenseQA',
      unit: '%',
      better: 'higher',
      note: 'Table 8 sets an 8,192-token context and a limit of 512 new tokens.',
    },
    gsm8k: {
      name: 'GSM8K',
      unit: '%',
      better: 'higher',
      note: 'Table 8 sets an 8,192-token context and a limit of 512 new tokens.',
    },
    game24: {
      name: 'Game24',
      unit: '%',
      better: 'higher',
      note: 'Table 8 sets an 8,192-token context and a limit of 2,048 new tokens.',
    },
    logiQA: {
      name: 'LogiQA',
      unit: '%',
      better: 'higher',
      note: 'Table 8 sets an 8,192-token context and a limit of 512 new tokens.',
    },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'b51419617d152cd249ef',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 6,
      figureDigest: '113f45f5a52b95fea633',
      names: {
        '1': 'Qwen-7B-Instruct (version unspecified)',
        '2': 'Qwen-7B-Instruct (version unspecified)',
        '3': 'Qwen-7B-Instruct (version unspecified)',
        '4': 'Qwen-7B-Instruct (version unspecified)',
        '5': 'Qwen-7B-Instruct (version unspecified)',
        '6': 'Qwen-7B-Instruct (version unspecified)',
        '7': 'Qwen-7B-Instruct (version unspecified)',
      },
      settings: { '1': 'CoT', '2': 'CoD', '3': 'SoT', '4': 'ToT', '5': 'AoT' },
      harnessNames: { '6': 'SFT selector', '7': 'GRPO selector' },
      parameterCounts: { '1': 7, '2': 7, '3': 7, '4': 7, '5': 7, '6': 7, '7': 7 },
      metrics: { aime: 1, commonsenseQA: 2, gsm8k: 3, game24: 4, logiQA: 5 },
    },
  ],
};
const paper = publishedArxiv(config);
const settings = { anchor: 'A7.T8', figureDigest: 'f7b91ac617042a50ae7c', digest: '131abff2910519500875' };
export default {
  ...paper,
  async fetch() {
    const html = await paperHtml('https://arxiv.org/html/' + config.paper);
    const tables = publishedTables(html).filter((t) => t.anchor === settings.anchor);
    if (tables.length !== 1 || tables[0].digest !== settings.digest || tables[0].figureDigest !== settings.figureDigest)
      throw new Error('StyleBench settings changed or absent: ' + settings.anchor);
    return publishedRows(html, config.blocks);
  },
};
