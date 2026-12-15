import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml, paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'sheetrm',
  paper: '2403.03636',
  terms:
    'Results from Table 2, Table 4, Table 5, Table 12 of arXiv:2403.03636. The paper lists the arXiv.org perpetual non-exclusive license. Figure 4 on PDF page 7, Figure 11 on page 17, Table 13 and Appendix E supply additional backbone, error and cost results.',
  headline:
    'Pass@1 measures complete success on SheetRM’s 317 tasks. The paper also reports execution without exceptions and subtask success. The authors measured token use and time on 20 successful subtasks.',
  harnesses: 'system',
  stats: {
    exec1: { name: 'Exec@1', unit: '%', better: 'higher' },
    subpass1: { name: 'SubPass@1', unit: '%', better: 'higher' },
    exec1Change: { name: 'Exec@1 change (percentage points)', unit: 'score', better: 'higher' },
    pass1Change: { name: 'Pass@1 change (percentage points)', unit: 'score', better: 'higher' },
    subPass1Change: { name: 'SubPass@1 change (percentage points)', unit: 'score', better: 'higher' },
    successfulTaskCost: { name: 'Average cost per successful task', unit: 'usd', better: 'lower' },
    componentSystemPrompt: { name: 'System Prompt tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    componentFewshotDemonstrations: { name: 'Few-shot Demonstrations tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    componentPlanner: { name: 'Planner tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    componentInformer: { name: 'Informer tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    componentRetriever: { name: 'Retriever tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    subtaskTokens: { name: 'Average tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    subtaskSeconds: { name: 'Average time, 20 subtasks', unit: 'seconds', better: 'lower' },
    componentPlan: { name: 'Plan tokens, 20 subtasks', unit: 'tokens', better: 'lower' },
    errorType0: { name: 'Improper function calls, share of errors', unit: '%' },
    errorType1: { name: 'Inaccurate queries, share of errors', unit: '%' },
    errorType2: { name: 'Retrieval of irrelevant code snippets, share of errors', unit: '%' },
    errorType3: { name: 'Hallucinations, share of errors', unit: '%' },
    errorType4: { name: 'Failure to follow instructions, share of errors', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '924b4118f87fda034ef2',
      rows: [2, 3, 4, 5, 6, 8, 9, 10],
      model: 0,
      score: 4,
      figureDigest: '6227e9a88f27a01003a7',
      names: {
        '2': 'GPT-3.5 (VBA, snapshot unspecified)',
        '3': 'GPT-4 (OS-Copilot, snapshot unspecified)',
        '4': 'GPT-3.5 (SheetCopilot, snapshot unspecified)',
        '5': 'GPT-4 (SheetCopilot, snapshot unspecified)',
        '6': 'gpt-3.5-turbo-1106',
        '8': 'gpt-4-turbo-0409',
        '9': 'GPT-4o (snapshot unspecified)',
        '10': 'GPT-o1 (SheetRM, snapshot unspecified)',
      },
      settings: { '6': 'JSON, temperature 0.0' },
      harnessNames: {
        '2': 'VBA',
        '3': 'OS-Copilot',
        '4': 'SheetCopilot',
        '5': 'SheetCopilot',
        '6': 'SheetAgent',
        '8': 'SheetAgent',
        '9': 'SheetAgent',
        '10': 'SheetAgent',
      },
      metrics: { exec1: 3, subpass1: 5 },
    },
    {
      anchor: 'S4.T4',
      digest: '911fd9699b9e86e97799',
      rows: [2, 3, 4],
      model: 0,
      score: 2,
      figureDigest: '03010c944183f29ac275',
      names: { '2': 'gpt-3.5-turbo-1106', '3': 'gpt-3.5-turbo-1106', '4': 'gpt-3.5-turbo-1106' },
      harness: 'SheetAgent',
      settings: { '2': 'Without Informer', '3': 'Without Retriever', '4': 'Without Informer and Retriever' },
      metrics: {
        exec1: 1,
        subpass1: 3,
        exec1Change: [1, 1, 'parentheses'],
        pass1Change: [2, 1, 'parentheses'],
        subPass1Change: [3, 1, 'parentheses'],
      },
    },
    {
      anchor: 'S4.T5',
      digest: 'b83eadb60998e666729b',
      rows: [3, 4, 5],
      model: 0,
      score: 3,
      figureDigest: '9dd9b5bc70bcef3f9701',
      names: { '3': 'gpt-3.5-turbo-1106', '4': 'gpt-3.5-turbo-1106', '5': 'gpt-3.5-turbo-1106' },
      setting: 0,
      harness: 'SheetAgent',
      metrics: { exec1: 2, subpass1: 4 },
    },
    {
      anchor: 'A5.T12',
      digest: '5605a731594880070d7a',
      rows: [2, 3],
      model: 0,
      score: 2,
      figureDigest: 'bf91c7d057365ec89286',
      names: { '2': 'gpt-3.5-turbo-1106', '3': 'gpt-3.5-turbo-1106' },
      harness: 'SheetAgent',
      settings: { '2': 'JSON, temperature 0.2', '3': 'JSON, temperature 0.4' },
      metrics: { exec1: 1, subpass1: 3 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'd63743480465eea73ee5a0105fc74c20968347233e43b1ee3e485181fbcc3bc7'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 16) throw Error('Unexpected paper row count');

    // Additional printed values in the cited tables or prose, guarded by the paper hash.
    const extra: Record<number, Record<string, number>> = {
      '4': {
        successfulTaskCost: 0.0049,
        componentSystemPrompt: 324.0,
        componentFewshotDemonstrations: 2013.0,
        componentPlanner: 589.7,
        componentInformer: 513.9,
        componentRetriever: 625.3,
        subtaskTokens: 4065.9,
        subtaskSeconds: 6.9,
        errorType0: 25.2,
        errorType1: 26.8,
        errorType2: 21.8,
        errorType3: 14.3,
        errorType4: 12.0,
      },
      '2': {
        componentSystemPrompt: 1895.0,
        componentFewshotDemonstrations: 1592.0,
        componentPlan: 628.5,
        subtaskTokens: 4115.5,
        subtaskSeconds: 5.8,
      },
      '5': { errorType0: 28.3, errorType1: 29.6, errorType2: 26.2, errorType3: 7.2, errorType4: 8.6 },
    };
    for (const [idx, entry] of Object.entries(extra)) {
      const row = rows[Number(idx)];
      if (!row || Object.keys(entry).some((k) => row.metrics?.[k] !== undefined))
        throw Error('Unexpected or duplicate supplemental measure');
      row.metrics = { ...row.metrics, ...entry };
    }
    const chart = await paperChartRows(
      'https://arxiv.org/pdf/2403.03636',
      'bcb0613d82626793ff5f8729a0a8521228adf3fa72c0bc49a1728473b1613c31',
      [
        {
          model: 'Qwen-1.5 14B Chat (version conflict in SheetRM)',
          harness: 'SheetCopilot',
          score: 0,
          metrics: { exec1: 23.3, subpass1: 4.6 },
        },
        {
          model: 'Qwen-1.5 14B Chat (version conflict in SheetRM)',
          harness: 'SheetAgent',
          score: 7.6,
          metrics: {
            exec1: 48.9,
            subpass1: 20.6,
            errorType0: 14.0,
            errorType1: 9.3,
            errorType2: 7.5,
            errorType3: 31.7,
            errorType4: 37.5,
          },
        },
        { model: 'Meta-Llama-3-8B-Instruct', harness: 'SheetCopilot', score: 0, metrics: { exec1: 37.9, subpass1: 10.1 } },
        {
          model: 'Meta-Llama-3-8B-Instruct',
          harness: 'SheetAgent',
          score: 14.2,
          metrics: {
            exec1: 69.4,
            subpass1: 32.9,
            errorType0: 13.0,
            errorType1: 16.1,
            errorType2: 13.5,
            errorType3: 24.9,
            errorType4: 32.4,
          },
        },
        { model: 'claude-3-sonnet-20240229', harness: 'SheetCopilot', score: 0, metrics: { exec1: 54.6, subpass1: 19.1 } },
        {
          model: 'claude-3-sonnet-20240229',
          harness: 'SheetAgent',
          score: 26.5,
          metrics: {
            exec1: 92.7,
            subpass1: 65.3,
            errorType0: 28.5,
            errorType1: 24.0,
            errorType2: 21.7,
            errorType3: 13.2,
            errorType4: 12.5,
          },
        },
      ],
    );
    rows.push(...chart);

    return rows;
  },
};
export default board;
