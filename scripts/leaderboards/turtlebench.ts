// The paper has additional printed fields outside the regular grid format.
// Verify the full source before attaching the reviewed transcription by row.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'turtlebench',
  paper: '2410.05262',
  terms: 'Results from Tables 1 to 8 of arXiv:2410.05262. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 2, 3, 5 and 6 report accuracy over 1,532 guesses in Chinese and in the English translation. Table 1 identifies checkpoints. Table 4 compares two-shot with zero-shot accuracy in Chinese. Cost estimates cover the evaluation as described in Appendix E.',
  stats: {
    story: { name: 'Mean story accuracy', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: 'score', better: 'higher' },
    gain: { name: 'Change from Chinese zero-shot (points)', unit: 'score', better: 'higher' },
    inputUSD: {
      name: 'Input price per million tokens (USD)',
      unit: 'usd-per-mtok',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    outputUSD: {
      name: 'Output price per million tokens (USD)',
      unit: 'usd-per-mtok',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    combinedUSD: {
      name: 'Appendix E total cost (USD)',
      unit: 'usd',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    perKUSD: {
      name: 'Cost per thousand guesses (USD)',
      unit: 'usd',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    inputCNY: {
      name: 'Input price per million tokens (CNY)',
      unit: 'cny',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    outputCNY: {
      name: 'Output price per million tokens (CNY)',
      unit: 'cny',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    combinedCNY: {
      name: 'Appendix E total cost (CNY)',
      unit: 'cny',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    perKCNY: {
      name: 'Cost per thousand guesses (CNY)',
      unit: 'cny',
      better: 'lower',
      note: 'Appendix E covers all four runs together, except for the o1 models, which cover Chinese zero-shot only.',
    },
    combinedTokens: {
      name: 'Appendix E total tokens',
      unit: 'tokens',
      better: 'lower',
      note: 'The authors combine all four runs except for o1, which covers Chinese zero-shot only.',
    },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '395509457c3777935fca',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 2,
      figureDigest: '3fd4dbeb28f8b7e18438',
      names: {
        '1': 'gpt-4o-2024-08-06',
        '2': 'claude-3-5-sonnet-20240620',
        '3': 'o1-preview-2024-09-12',
        '4': 'Qwen2-72B-Instruct',
        '5': 'moonshot-v1-8k',
        '6': 'Meta-Llama-3.1-405B-Instruct',
        '7': 'DeepSeek-V2.5 (snapshot unspecified)',
        '8': 'Meta-Llama-3.1-70B-Instruct',
        '9': 'o1-mini-2024-09-12',
      },
      setting: 'Chinese, zero-shot',
      parameterCounts: { '4': 72.0, '6': 405.0, '7': 236.0, '8': 70.0 },
      metrics: { story: 1, f1: 3 },
    },
    {
      anchor: 'S3.T3',
      digest: '0ac1cdb2711291c0e084',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 2,
      figureDigest: 'e4bcc32967123e3a4b94',
      names: {
        '1': 'claude-3-5-sonnet-20240620',
        '2': 'gpt-4o-2024-08-06',
        '3': 'Qwen2-72B-Instruct',
        '4': 'moonshot-v1-8k',
        '5': 'Meta-Llama-3.1-405B-Instruct',
        '6': 'DeepSeek-V2.5 (snapshot unspecified)',
        '7': 'Meta-Llama-3.1-70B-Instruct',
      },
      setting: 'Chinese, two-shot',
      parameterCounts: { '3': 72.0, '5': 405.0, '6': 236.0, '7': 70.0 },
      metrics: { story: 1, f1: 3 },
      supplements: [
        {
          anchor: 'S3.T4',
          digest: '0c4a68895d7d2da9d335',
          rows: [1, 2, 3, 4, 5, 6, 7],
          model: 0,
          metrics: { gain: 3 },
          figureDigest: '92b06025a485d278025a',
        },
      ],
    },
    {
      anchor: 'S3.T5',
      digest: '758e7748773eaf76e950',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 2,
      figureDigest: 'bc299f989cb50c9f551c',
      names: {
        '1': 'Meta-Llama-3.1-405B-Instruct',
        '2': 'claude-3-5-sonnet-20240620',
        '3': 'o1-preview-2024-09-12',
        '4': 'Qwen2-72B-Instruct',
        '5': 'Meta-Llama-3.1-70B-Instruct',
        '6': 'moonshot-v1-8k',
        '7': 'gpt-4o-2024-08-06',
        '8': 'o1-mini-2024-09-12',
        '9': 'DeepSeek-V2.5 (snapshot unspecified)',
      },
      setting: 'English translation, zero-shot',
      parameterCounts: { '1': 405.0, '4': 72.0, '5': 70.0, '9': 236.0 },
      metrics: { story: 1, f1: 3 },
    },
    {
      anchor: 'S3.T6',
      digest: 'c47facba33ad78b0e3d6',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 2,
      figureDigest: 'a4259ba9e906a7b1ca2a',
      names: {
        '1': 'claude-3-5-sonnet-20240620',
        '2': 'Meta-Llama-3.1-405B-Instruct',
        '3': 'gpt-4o-2024-08-06',
        '4': 'Qwen2-72B-Instruct',
        '5': 'moonshot-v1-8k',
        '6': 'Meta-Llama-3.1-70B-Instruct',
        '7': 'DeepSeek-V2.5 (snapshot unspecified)',
      },
      setting: 'English translation, two-shot',
      parameterCounts: { '2': 405.0, '4': 72.0, '6': 70.0, '7': 236.0 },
      metrics: { story: 1, f1: 3 },
    },
  ],
};
const board = publishedArxiv(config);
const extra: Record<number, Record<string, number>> = {
  '0': { inputUSD: 5.0, outputUSD: 15.0, combinedUSD: 11.51, perKUSD: 1.87, combinedTokens: 4526769 },
  '1': { inputUSD: 3.0, outputUSD: 15.0, combinedUSD: 21.7, perKUSD: 3.54, combinedTokens: 5808712 },
  '2': { inputUSD: 15.0, outputUSD: 60.0, combinedUSD: 290.1, perKUSD: 189.36, combinedTokens: 6324152 },
  '8': { inputUSD: 3.0, outputUSD: 12.0, combinedUSD: 41.94, perKUSD: 27.38, combinedTokens: 4758673 },
  '9': { inputUSD: 3.0, outputUSD: 15.0, combinedUSD: 21.7, perKUSD: 3.54, combinedTokens: 5808712 },
  '10': { inputUSD: 5.0, outputUSD: 15.0, combinedUSD: 11.51, perKUSD: 1.87, combinedTokens: 4526769 },
  '17': { inputUSD: 3.0, outputUSD: 15.0, combinedUSD: 21.7, perKUSD: 3.54, combinedTokens: 5808712 },
  '22': { inputUSD: 5.0, outputUSD: 15.0, combinedUSD: 11.51, perKUSD: 1.87, combinedTokens: 4526769 },
  '25': { inputUSD: 3.0, outputUSD: 15.0, combinedUSD: 21.7, perKUSD: 3.54, combinedTokens: 5808712 },
  '27': { inputUSD: 5.0, outputUSD: 15.0, combinedUSD: 11.51, perKUSD: 1.87, combinedTokens: 4526769 },
  '3': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 17.83, perKCNY: 2.91, combinedTokens: 4316888 },
  '5': { inputCNY: 21.0, outputCNY: 21.0, combinedCNY: 98.59, perKCNY: 16.09, combinedTokens: 4694779 },
  '6': { inputCNY: 1.33, outputCNY: 1.33, combinedCNY: 5.87, perKCNY: 0.96, combinedTokens: 4411584 },
  '7': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 19.39, perKCNY: 3.16, combinedTokens: 4694654 },
  '11': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 17.83, perKCNY: 2.91, combinedTokens: 4316888 },
  '13': { inputCNY: 21.0, outputCNY: 21.0, combinedCNY: 98.59, perKCNY: 16.09, combinedTokens: 4694779 },
  '14': { inputCNY: 1.33, outputCNY: 1.33, combinedCNY: 5.87, perKCNY: 0.96, combinedTokens: 4411584 },
  '15': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 19.39, perKCNY: 3.16, combinedTokens: 4694654 },
  '16': { inputCNY: 21.0, outputCNY: 21.0, combinedCNY: 98.59, perKCNY: 16.09, combinedTokens: 4694779 },
  '19': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 17.83, perKCNY: 2.91, combinedTokens: 4316888 },
  '20': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 19.39, perKCNY: 3.16, combinedTokens: 4694654 },
  '24': { inputCNY: 1.33, outputCNY: 1.33, combinedCNY: 5.87, perKCNY: 0.96, combinedTokens: 4411584 },
  '26': { inputCNY: 21.0, outputCNY: 21.0, combinedCNY: 98.59, perKCNY: 16.09, combinedTokens: 4694779 },
  '28': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 17.83, perKCNY: 2.91, combinedTokens: 4316888 },
  '30': { inputCNY: 4.13, outputCNY: 4.13, combinedCNY: 19.39, perKCNY: 3.16, combinedTokens: 4694654 },
  '31': { inputCNY: 1.33, outputCNY: 1.33, combinedCNY: 5.87, perKCNY: 0.96, combinedTokens: 4411584 },
};
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  if (createHash('sha256').update(html).digest('hex') !== '0fee11a2c4a3a019f34c45990a46f6b19d490495557a39ee986af1965fe802ee')
    throw new Error('Paper changed since transcription');
  const rows = publishedRows(html, config.blocks);
  for (const [i, values] of Object.entries(extra)) {
    const row = rows[Number(i)];
    if (!row || Object.keys(values).some((key) => row.metrics?.[key] !== undefined))
      throw new Error('Invalid supplemental row');
    row.metrics = { ...row.metrics, ...values };
  }
  return rows;
};
export default board;
