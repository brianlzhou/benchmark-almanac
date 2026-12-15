import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'raguard',
  paper: '2502.16101',
  terms: 'Results from Table 2, Table 3 of arXiv:2502.16101. The paper lists CC BY 4.0.',
  headline:
    'Table 2 gives accuracy across three tasks under five retrieval settings. Table 3 reports relative percentage changes from the zero-context baseline. A negative value means accuracy fell.',
  aliases: { 'DeepSeek-R1': 'deepseek-r1' },
  stats: { change: { name: 'Relative change', unit: 'score', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'd24ac05de9544b23a8c7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 2,
      figureDigest: 'd2cdc62cf48f885ada41',
      // Table 2 spans three Open Source columns and three Closed Source columns.
      // The final two columns are headed Reasoning only.
      weightRows: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false },
      transpose: true,
      names: {
        '1': 'OLMo-1B',
        '2': 'Llama-3-8B-Instruct',
        '3': 'Mistral-7B-Instruct (version unspecified)',
        '4': 'Gemini 1.5 Flash (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '7': 'DeepSeek-R1',
        '8': 'o4-mini',
      },
      setting: 'Zero-Context Prediction',
    },
    {
      anchor: 'S4.T2',
      digest: 'd24ac05de9544b23a8c7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 3,
      figureDigest: 'd2cdc62cf48f885ada41',
      // Table 2 spans three Open Source columns and three Closed Source columns.
      // The final two columns are headed Reasoning only.
      weightRows: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false },
      transpose: true,
      names: {
        '1': 'OLMo-1B',
        '2': 'Llama-3-8B-Instruct',
        '3': 'Mistral-7B-Instruct (version unspecified)',
        '4': 'Gemini 1.5 Flash (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '7': 'DeepSeek-R1',
        '8': 'o4-mini',
      },
      setting: 'RAG-1',
      supplements: [
        {
          anchor: 'A4.T3',
          digest: 'a70236613f3f7769b277',
          rows: [1, 2, 3, 4, 5, 6, 7, 8],
          model: 1,
          metrics: { change: [3, 1, 'arrowChange'] },
          transpose: true,
          figureDigest: '53613626353eadf0252c',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'd24ac05de9544b23a8c7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 4,
      figureDigest: 'd2cdc62cf48f885ada41',
      // Table 2 spans three Open Source columns and three Closed Source columns.
      // The final two columns are headed Reasoning only.
      weightRows: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false },
      transpose: true,
      names: {
        '1': 'OLMo-1B',
        '2': 'Llama-3-8B-Instruct',
        '3': 'Mistral-7B-Instruct (version unspecified)',
        '4': 'Gemini 1.5 Flash (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '7': 'DeepSeek-R1',
        '8': 'o4-mini',
      },
      setting: 'RAG-5',
      supplements: [
        {
          anchor: 'A4.T3',
          digest: 'a70236613f3f7769b277',
          rows: [1, 2, 3, 4, 5, 6, 7, 8],
          model: 1,
          metrics: { change: [4, 1, 'arrowChange'] },
          transpose: true,
          figureDigest: '53613626353eadf0252c',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'd24ac05de9544b23a8c7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 5,
      figureDigest: 'd2cdc62cf48f885ada41',
      // Table 2 spans three Open Source columns and three Closed Source columns.
      // The final two columns are headed Reasoning only.
      weightRows: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false },
      transpose: true,
      names: {
        '1': 'OLMo-1B',
        '2': 'Llama-3-8B-Instruct',
        '3': 'Mistral-7B-Instruct (version unspecified)',
        '4': 'Gemini 1.5 Flash (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '7': 'DeepSeek-R1',
        '8': 'o4-mini',
      },
      setting: 'Oracle Retrieval (All)',
      supplements: [
        {
          anchor: 'A4.T3',
          digest: 'a70236613f3f7769b277',
          rows: [1, 2, 3, 4, 5, 6, 7, 8],
          model: 1,
          metrics: { change: [5, 1, 'arrowChange'] },
          transpose: true,
          figureDigest: '53613626353eadf0252c',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'd24ac05de9544b23a8c7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 1,
      score: 6,
      figureDigest: 'd2cdc62cf48f885ada41',
      // Table 2 spans three Open Source columns and three Closed Source columns.
      // The final two columns are headed Reasoning only.
      weightRows: { 1: true, 2: true, 3: true, 4: false, 5: false, 6: false },
      transpose: true,
      names: {
        '1': 'OLMo-1B',
        '2': 'Llama-3-8B-Instruct',
        '3': 'Mistral-7B-Instruct (version unspecified)',
        '4': 'Gemini 1.5 Flash (snapshot unspecified)',
        '5': 'GPT-4o (snapshot unspecified)',
        '6': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '7': 'DeepSeek-R1',
        '8': 'o4-mini',
      },
      setting: 'Oracle Retrieval (Misleading)',
      supplements: [
        {
          anchor: 'A4.T3',
          digest: 'a70236613f3f7769b277',
          rows: [1, 2, 3, 4, 5, 6, 7, 8],
          model: 1,
          metrics: { change: [6, 1, 'arrowChange'] },
          transpose: true,
          figureDigest: '53613626353eadf0252c',
        },
      ],
    },
  ],
});
