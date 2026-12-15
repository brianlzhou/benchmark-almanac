import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'qrdata',
  paper: '2402.17644',
  terms:
    'Results from Table 2, Table 4 of arXiv:2402.17644. The paper lists CC BY-NC-SA 4.0. Section 4 gives two 33B scores and execution success rates. Table 7 breaks down 50 sampled errors.',
  headline:
    'Table 2 and Section 4 give accuracy on all 411 QRData questions. The authors used temperature 0, up to 512 new tokens and up to ten steps for ReAct. Table 4 separately tests causal multiple choice with and without data.',
  parts: {
    multi: { name: 'Multiple choice', unit: '%', better: 'higher', group: 'Answer type' },
    number: { name: 'Numerical', unit: '%', better: 'higher', group: 'Answer type' },
    statistical: { name: 'Statistical', unit: '%', better: 'higher', group: 'Reasoning' },
    causal: { name: 'Causal', unit: '%', better: 'higher', group: 'Reasoning' },
    causalChoice: { name: 'Causal multiple choice with data', unit: '%', better: 'higher', group: 'Causal multiple choice' },
  },
  stats: {
    noData: { name: 'Causal multiple choice without data', unit: '%', better: 'higher' },
    executionRate: { name: 'Execution success rate', unit: '%', better: 'higher' },
    error1: { name: 'Data Analysis, share of 50 sampled errors', unit: '%' },
    error2: { name: 'Knowledge Recall, share of 50 sampled errors', unit: '%' },
    error3: { name: 'Equation Formulation, share of 50 sampled errors', unit: '%' },
    error4: { name: 'Calculation, share of 50 sampled errors', unit: '%' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [3],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '3': 'TableLlama-7B' },
      setting: 'Table question answering',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [5],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '5': 'Llama-2-7B-Chat' },
      setting: 'Chain of thought',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [6, 7],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '6': 'AgentLM-7B', '7': 'WizardMath-7B (version unspecified)' },
      setting: 'Chain of thought',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [8, 9],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '8': 'CodeLlama-7B-Instruct', '9': 'DeepSeek-Coder-6.7B-Instruct' },
      setting: 'Chain of thought',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [10, 11],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '10': 'Gemini Pro (snapshot unspecified)', '11': 'GPT-4 (QRData, snapshot unspecified)' },
      setting: 'Chain of thought',
      openWeights: false,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [13, 14, 15, 16, 17],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: {
        '13': 'Llama-2-7B-Chat',
        '14': 'AgentLM-7B',
        '15': 'WizardMath-7B (version unspecified)',
        '16': 'CodeLlama-7B-Instruct',
        '17': 'DeepSeek-Coder-6.7B-Instruct',
      },
      setting: 'Program of thoughts',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [18, 19],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '18': 'Gemini Pro (snapshot unspecified)', '19': 'GPT-4 (QRData, snapshot unspecified)' },
      setting: 'Program of thoughts',
      openWeights: false,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [21, 22, 23, 24, 25],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: {
        '21': 'Llama-2-7B-Chat',
        '22': 'AgentLM-7B',
        '23': 'WizardMath-7B (version unspecified)',
        '24': 'CodeLlama-7B-Instruct',
        '25': 'DeepSeek-Coder-6.7B-Instruct',
      },
      setting: 'ReAct, up to 10 steps',
      params: [1, 1, 'billions'],
      openWeights: true,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [26],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '26': 'Gemini Pro (snapshot unspecified)' },
      setting: 'ReAct, up to 10 steps',
      openWeights: false,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
      supplements: [
        {
          anchor: 'S5.T4',
          digest: '2d98fb266abe144b3a56',
          rows: [3],
          model: 0,
          metrics: { causalChoice: 1, noData: 2 },
          figureDigest: '6b23af5873304dba2aa8',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [27],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '27': 'GPT-4 (QRData, snapshot unspecified)' },
      setting: 'ReAct, up to 10 steps',
      openWeights: false,
      metrics: { number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
    },
    {
      anchor: 'S4.T2',
      digest: 'e53f86f497a4398e642f',
      rows: [29, 30],
      model: 0,
      score: 2,
      figureDigest: '74b069fbb27a29ee7b53',
      names: { '29': 'gpt-3.5-turbo-1106', '30': 'gpt-4-1106-preview' },
      setting: 'Code interpreter assistant',
      openWeights: false,
      metrics: { multi: [3, 1, 'first'], number: [3, 1, 'second'], statistical: [4, 1, 'first'], causal: [4, 1, 'second'] },
      supplements: [
        {
          anchor: 'S5.T4',
          digest: '2d98fb266abe144b3a56',
          rows: [2, 4],
          model: 0,
          metrics: { causalChoice: 1, noData: 2 },
          figureDigest: '6b23af5873304dba2aa8',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'c2e886333ba9b46bc2916bb70ef8341bd5885e458108813a921a9d14bba4bc0d'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 24) throw Error('Unexpected paper row count');

    // Additional printed values in the cited tables or prose, guarded by the paper hash.
    const extra: Record<number, Record<string, number>> = {
      '11': { executionRate: 73 },
      '12': { executionRate: 89 },
      '23': { error1: 34.0, error2: 44.0, error3: 16.0, error4: 6.0 },
    };
    for (const [idx, entry] of Object.entries(extra)) {
      const row = rows[Number(idx)];
      if (!row || Object.keys(entry).some((k) => row.metrics?.[k] !== undefined))
        throw Error('Unexpected or duplicate supplemental measure');
      row.metrics = { ...row.metrics, ...entry };
    }
    // Section 4 also gives both overall scores for the 33B checkpoint in prose.
    rows.push(
      ...[
        { model: 'DeepSeek-Coder-33B-Instruct', params: 33, open: true, score: 31.9, setting: 'Program of thoughts' },
        { model: 'DeepSeek-Coder-33B-Instruct', params: 33, open: true, score: 27.0, setting: 'ReAct, up to 10 steps' },
      ],
    );

    return rows;
  },
};
export default board;
