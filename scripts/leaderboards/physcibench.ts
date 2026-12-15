// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Gemini 3 Flash (snapshot unspecified)',
    score: 28.5,
    metrics: {
      multimodalQA: 30.77,
      longContextQA: 16.67,
      scientificReasoning: 41.67,
      structuredInformationExtraction: 27.5,
      codeGeneration: 40.0,
      experimentalDesign: 17.14,
    },
  },
  {
    model: 'Gemini 3 Pro (snapshot unspecified)',
    score: 25.0,
    metrics: {
      multimodalQA: 25.64,
      longContextQA: 13.33,
      scientificReasoning: 41.67,
      structuredInformationExtraction: 22.5,
      codeGeneration: 30.0,
      experimentalDesign: 17.14,
    },
  },
  {
    model: 'Kimi K2.5',
    score: 22.0,
    metrics: {
      multimodalQA: 20.51,
      longContextQA: 13.33,
      scientificReasoning: 36.11,
      structuredInformationExtraction: 25.0,
      codeGeneration: 35.0,
      experimentalDesign: 5.71,
    },
  },
  {
    model: 'Grok 4.1 Fast Reasoning',
    score: 22.0,
    metrics: {
      multimodalQA: 12.82,
      longContextQA: 10.0,
      scientificReasoning: 41.67,
      structuredInformationExtraction: 20.0,
      codeGeneration: 40.0,
      experimentalDesign: 14.29,
    },
  },
  {
    model: 'GPT-5.2',
    score: 19.0,
    metrics: {
      multimodalQA: 12.82,
      longContextQA: 10.0,
      scientificReasoning: 36.11,
      structuredInformationExtraction: 20.0,
      codeGeneration: 25.0,
      experimentalDesign: 11.43,
    },
  },
  {
    model: 'Claude Opus 4.5',
    score: 17.0,
    metrics: {
      multimodalQA: 10.26,
      longContextQA: 6.67,
      scientificReasoning: 30.56,
      structuredInformationExtraction: 17.5,
      codeGeneration: 30.0,
      experimentalDesign: 11.43,
    },
  },
  {
    model: 'Intern-S1-Pro',
    score: 16.5,
    metrics: {
      multimodalQA: 12.82,
      longContextQA: 3.33,
      scientificReasoning: 25.0,
      structuredInformationExtraction: 17.5,
      codeGeneration: 45.0,
      experimentalDesign: 5.71,
    },
  },
  {
    model: 'deep-research-pro-preview-12-2025',
    score: 33.5,
    metrics: {
      multimodalQA: 35.9,
      longContextQA: 13.33,
      scientificReasoning: 58.33,
      structuredInformationExtraction: 40.0,
      codeGeneration: 30.0,
      experimentalDesign: 17.14,
    },
    harness: 'Gemini Deep Research',
  },
  {
    model: 'o4-mini',
    score: 30.0,
    metrics: {
      multimodalQA: 33.33,
      longContextQA: 13.33,
      scientificReasoning: 38.89,
      structuredInformationExtraction: 42.5,
      codeGeneration: 40.0,
      experimentalDesign: 11.43,
    },
    harness: 'OpenAI Deep Research',
  },
  {
    model: 'ODR-smolagents (backend unspecified)',
    score: 21.5,
    metrics: {
      multimodalQA: 20.51,
      longContextQA: 23.33,
      scientificReasoning: 11.11,
      structuredInformationExtraction: 35.0,
      codeGeneration: 45.0,
      experimentalDesign: 2.86,
    },
    harness: 'ODR-smolagents',
  },
  {
    model: 'Gemini 3 Flash Preview',
    score: 41.0,
    metrics: {
      multimodalQA: 43.58,
      longContextQA: 23.33,
      scientificReasoning: 58.33,
      structuredInformationExtraction: 55.0,
      codeGeneration: 45.0,
      experimentalDesign: 17.14,
    },
    harness: 'DelveAgent',
  },
];
const board: Leaderboard = {
  headline:
    'Figure 4 reports accuracy on 200 questions and six subject breakdowns. Figure 3 independently gives the ten baselines. DelveAgent uses Gemini 3 Flash Preview for planning and worker calls.',
  parts: {
    multimodalQA: { name: 'Multimodal QA', unit: '%', better: 'higher' },
    longContextQA: { name: 'Long-context QA', unit: '%', better: 'higher' },
    scientificReasoning: { name: 'Scientific reasoning', unit: '%', better: 'higher' },
    structuredInformationExtraction: { name: 'Structured information extraction', unit: '%', better: 'higher' },
    codeGeneration: { name: 'Code generation', unit: '%', better: 'higher' },
    experimentalDesign: { name: 'Experimental design', unit: '%', better: 'higher' },
  },
  harnesses: 'system',
  benchmark: 'physcibench',
  terms: 'Results from Figures 3 and 4 of arXiv:2606.18648. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2606.18648',
  feed: 'https://arxiv.org/pdf/2606.18648',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'f939bf7a0f072e19397bfc9f79f102b2b2c5e148a393e4b11947b505399e99b6', rows);
  },
};
export default board;
