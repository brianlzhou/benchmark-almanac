import type { LeaderboardRow } from './types.ts';
import { publishedArxiv } from '../lib/boards/published-arxiv.ts';
const paper = publishedArxiv({
  benchmark: 'fingaia',
  paper: '2507.17186',
  terms:
    'Results from Table 2, Table 6, Table 5, Table 3 of arXiv:2507.17186. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports weighted accuracy on 407 tasks for each agent. Table 5 excludes unsupported files and omits Cashcat DeepResearch. Table 3 compares three agents on a separate 50-question sample.',
  parts: {
    customerDataAnalytics: { name: 'Customer data analytics', unit: '%', better: 'higher', group: 'Operational analytics' },
    transactionRiskAssessment: {
      name: 'Transaction risk assessment',
      unit: '%',
      better: 'higher',
      group: 'Operational analytics',
    },
    financialDataStatistics: { name: 'Financial data statistics', unit: '%', better: 'higher', group: 'Asset decision' },
    loanCreditAnalysis: { name: 'Loan credit analysis', unit: '%', better: 'higher', group: 'Asset decision' },
    fraudDetectionAnalysis: { name: 'Fraud detection analysis', unit: '%', better: 'higher', group: 'Asset decision' },
    riskManagementAnalysis: { name: 'Risk management analysis', unit: '%', better: 'higher', group: 'Strategic risk' },
    portfolioFundAllocation: { name: 'Portfolio fund allocation', unit: '%', better: 'higher', group: 'Strategic risk' },
    marketTrendForecasting: { name: 'Market trend forecasting', unit: '%', better: 'higher', group: 'Strategic risk' },
  },
  stats: {
    exec1: { name: 'Executable tasks · Customer data analytics', unit: '%', better: 'higher' },
    exec2: { name: 'Executable tasks · Transaction risk assessment', unit: '%', better: 'higher' },
    exec3: { name: 'Executable tasks · Financial data statistics', unit: '%', better: 'higher' },
    exec4: { name: 'Executable tasks · Loan credit analysis', unit: '%', better: 'higher' },
    exec5: { name: 'Executable tasks · Fraud detection analysis', unit: '%', better: 'higher' },
    exec6: { name: 'Executable tasks · Risk management analysis', unit: '%', better: 'higher' },
    exec7: { name: 'Executable tasks · Portfolio fund allocation', unit: '%', better: 'higher' },
    exec8: { name: 'Executable tasks · Market trend forecasting', unit: '%', better: 'higher' },
    exec9: { name: 'Executable tasks · Weighted average', unit: '%', better: 'higher' },
    study1: { name: '50-question study · Operational analytics', unit: '%', better: 'higher' },
    study2: { name: '50-question study · Asset decision', unit: '%', better: 'higher' },
    study3: { name: '50-question study · Strategic risk', unit: '%', better: 'higher' },
    study4: { name: '50-question study · Average', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'Sx3.T2',
      digest: '67a2550011dea92a1511',
      rows: [2, 3, 9],
      model: 0,
      score: 9,
      figureDigest: '24458163c2576a572783',
      settings: { '2': 'Zero-shot, Web UI', '3': 'Zero-shot, Web UI', '9': 'Zero-shot, Weights' },
      weightRows: { '2': false, '3': false, '9': true },
      metrics: {
        customerDataAnalytics: 1,
        transactionRiskAssessment: 2,
        financialDataStatistics: 3,
        loanCreditAnalysis: 4,
        fraudDetectionAnalysis: 5,
        riskManagementAnalysis: 6,
        portfolioFundAllocation: 7,
        marketTrendForecasting: 8,
      },
      supplements: [
        {
          anchor: 'A2.T6',
          digest: '3b285462936a3b455756',
          rows: [1, 2, 10],
          model: 1,
          metrics: {},
          figureDigest: '631a99a82cf37f50a381',
        },
        {
          anchor: 'A2.T5',
          digest: '2030c1bdfeff91ca6342',
          rows: [2, 3, 9],
          model: 0,
          metrics: { exec1: 1, exec2: 2, exec3: 3, exec4: 4, exec5: 5, exec6: 6, exec7: 7, exec8: 8, exec9: 9 },
          figureDigest: '5f73ad342fb083fa1ad7',
        },
        {
          anchor: 'Sx3.T3',
          digest: 'bd00995c3687923b27d2',
          rows: [3, 4, 5],
          model: 1,
          metrics: { study1: 2, study2: 3, study3: 4, study4: 5 },
          labels: { 'ChatGPT(DeepResearch)': 'ChatGPT (DeepResearch)' },
          figureDigest: 'dead9612e3f26bbb9988',
        },
      ],
    },
    {
      anchor: 'Sx3.T2',
      digest: '67a2550011dea92a1511',
      rows: [4],
      model: 0,
      score: 9,
      figureDigest: '24458163c2576a572783',
      settings: { '4': 'Zero-shot, Web UI' },
      weightRows: { '4': false },
      metrics: {
        customerDataAnalytics: 1,
        transactionRiskAssessment: 2,
        financialDataStatistics: 3,
        loanCreditAnalysis: 4,
        fraudDetectionAnalysis: 5,
        riskManagementAnalysis: 6,
        portfolioFundAllocation: 7,
        marketTrendForecasting: 8,
      },
      supplements: [
        {
          anchor: 'A2.T6',
          digest: '3b285462936a3b455756',
          rows: [4],
          model: 1,
          metrics: {},
          figureDigest: '631a99a82cf37f50a381',
        },
      ],
    },
    {
      anchor: 'Sx3.T2',
      digest: '67a2550011dea92a1511',
      rows: [5, 6, 7, 8, 10, 11],
      model: 0,
      score: 9,
      figureDigest: '24458163c2576a572783',
      settings: {
        '5': 'Zero-shot, Web UI',
        '6': 'Zero-shot, Web UI',
        '7': 'Zero-shot, Web UI',
        '8': 'Zero-shot, Web UI',
        '10': 'Zero-shot, Web UI',
        '11': 'Zero-shot, Plugin',
      },
      weightRows: { '5': false, '6': false, '7': false, '8': false, '10': false, '11': false },
      metrics: {
        customerDataAnalytics: 1,
        transactionRiskAssessment: 2,
        financialDataStatistics: 3,
        loanCreditAnalysis: 4,
        fraudDetectionAnalysis: 5,
        riskManagementAnalysis: 6,
        portfolioFundAllocation: 7,
        marketTrendForecasting: 8,
      },
      supplements: [
        {
          anchor: 'A2.T6',
          digest: '3b285462936a3b455756',
          rows: [3, 6, 5, 7, 9, 8],
          model: 1,
          metrics: {},
          figureDigest: '631a99a82cf37f50a381',
        },
        {
          anchor: 'A2.T5',
          digest: '2030c1bdfeff91ca6342',
          rows: [4, 5, 7, 6, 8, 10],
          model: 0,
          metrics: { exec1: 1, exec2: 2, exec3: 3, exec4: 4, exec5: 5, exec6: 6, exec7: 7, exec8: 8, exec9: 9 },
          figureDigest: '5f73ad342fb083fa1ad7',
        },
      ],
    },
  ],
});
// Each maker is the Creator in Table 6. The corresponding Table 6 row and figure digest are checked above.
const extra: Array<Pick<LeaderboardRow, 'score' | 'agentOrg' | 'metrics' | 'cost' | 'tokens'>> = [
  { score: 48.9, agentOrg: 'OpenAI' },
  { score: 37.0, agentOrg: 'Perplexity AI' },
  { score: 21.8, agentOrg: 'CAMEL-AI' },
  { score: 33.2, agentOrg: 'FinStep' },
  { score: 28.6, agentOrg: 'Moonshot AI' },
  { score: 28.2, agentOrg: 'Google' },
  { score: 24.7, agentOrg: 'xAI' },
  { score: 23.7, agentOrg: 'Beijing Jisha Chengta Technology' },
  { score: 16.9, agentOrg: 'Kompas AI' },
  { score: 13.1, agentOrg: 'Zhipu AI' },
];
export default {
  ...paper,
  async fetch() {
    const rows = await paper.fetch();
    if (rows.length !== extra.length) throw new Error('Unexpected paper row count');
    for (const [i, row] of rows.entries()) {
      const { score, metrics, ...fields } = extra[i];
      if (Math.abs(score - row.score) > 1e-9) throw new Error('Review supplement at row ' + i);
      for (const key of Object.keys(fields)) if (key in row) throw new Error('Repeated field ' + key);
      for (const key of Object.keys(metrics ?? {}))
        if (row.metrics?.[key] !== undefined) throw new Error('Repeated measure ' + key);
      Object.assign(row, fields);
      if (metrics) row.metrics = { ...row.metrics, ...metrics };
    }
    return rows;
  },
};
