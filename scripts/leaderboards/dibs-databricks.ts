// Domain Intelligence Benchmark Suite (DIBS, Databricks): 14 models across 9 enterprise and academic tasks
// covering Data Extraction, Tool Use (Function Calling), and Agent Workflows (RAG). Transcribed from Databricks's
// overview heatmap (2 passes, SHA-256 verified). Headline is the plain mean across all 9 tasks (0–100).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';

const PAGE = 'https://www.databricks.com/blog/benchmarking-domain-intelligence';
const IMG = 'https://www.databricks.com/sites/default/files/inline-images/benchmark-overview-heatmap.png';
const SHA256 = 'e480c4ed9bd5790d3ec0428c7a4f8c42bf55aff2ba9e31428ec74bdeb864d5e3';
const DATE = '2024-12-17';

const TASKS = [
  'text2json',
  'bfclFullUniverse',
  'bfclRetrieval',
  'bfcl',
  'nexus',
  'financeBench',
  'docsQa',
  'manufactQa',
  'nq',
] as const;

const RAW: [model: string, scores: [number, number, number, number, number, number, number, number, number]][] = [
  ['GPT-o1-preview', [62.6, 0.0, 64.5, 84.6, 70.4, 62.4, 84.9, 85.5, 88.0]],
  ['GPT-o1-mini', [62.4, 0.0, 65.7, 85.6, 72.6, 50.7, 92.8, 87.4, 88.1]],
  ['GPT-4o', [60.9, 0.0, 49.2, 79.2, 69.5, 51.6, 74.3, 70.4, 89.3]],
  ['GPT-4o-mini', [61.8, 0.0, 61.7, 83.6, 54.4, 52.0, 73.6, 69.7, 88.5]],
  ['Claude 3.5 Sonnet (new)', [62.3, 0.0, 64.2, 86.3, 70.2, 56.7, 84.4, 82.0, 89.7]],
  ['Claude 3 Opus', [62.0, 0.0, 60.0, 85.1, 42.3, 50.9, 72.4, 70.6, 91.1]],
  ['Claude 3.5 Haiku', [51.6, 0.0, 58.5, 81.1, 37.1, 50.0, 81.3, 80.2, 85.9]],
  ['Llama 3.1 405B', [61.0, 0.0, 70.6, 92.4, 62.9, 50.4, 68.8, 67.9, 87.4]],
  ['Llama 3.1 70B', [60.8, 0.0, 63.6, 90.2, 62.7, 46.9, 55.4, 60.5, 87.7]],
  ['Llama 3.1 8B', [55.3, 0.0, 50.9, 86.6, 51.6, 43.3, 63.6, 58.4, 79.3]],
  ['Gemini 1.5 Flash', [55.6, 38.2, 49.5, 86.9, 59.4, 37.8, 39.6, 36.4, 87.0]],
  ['Gemini 1.5 Pro', [61.6, 59.6, 62.2, 87.8, 68.4, 47.6, 68.4, 56.3, 88.9]],
  ['Llama3.2 3B', [36.3, 0.0, 55.9, 85.2, 42.2, 31.8, 42.0, 35.2, 67.3]],
  ['Llama3.2 1B', [15.0, 0.0, 27.2, 63.9, 22.1, 13.1, 30.5, 32.8, 26.7]],
];

const board: Leaderboard = {
  benchmark: 'dibs-databricks',
  static: 'paper',
  url: PAGE,
  feed: IMG,
  headline: 'Mean score across all 9 DIBS enterprise and academic tasks (0–100)',
  terms: 'Published by Databricks on databricks.com/blog/benchmarking-domain-intelligence; source attribution applies.',
  aliases: {
    'GPT-o1-preview': 'o1-preview',
    'GPT-o1-mini': 'o1-mini',
    'Claude 3.5 Sonnet (new)': 'claude-3-5-sonnet-october-2024',
  },
  parts: {
    text2json: { name: 'Text2JSON', group: 'Data Extraction' },
    bfclFullUniverse: { name: 'BFCL-Full-Universe', group: 'Tool Use' },
    bfclRetrieval: { name: 'BFCL-Retrieval', group: 'Tool Use' },
    bfcl: { name: 'BFCL', group: 'Tool Use' },
    nexus: { name: 'Nexus', group: 'Tool Use' },
    financeBench: { name: 'FinanceBench', group: 'Agent Workflows (RAG)' },
    docsQa: { name: 'DocsQA', group: 'Agent Workflows (RAG)' },
    manufactQa: { name: 'ManufactQA', group: 'Agent Workflows (RAG)' },
    nq: { name: 'NQ', group: 'Agent Workflows (RAG)' },
  },
  async fetch() {
    return checked(
      await chartRows(
        IMG,
        SHA256,
        RAW.map(([rawModel, vals]) => {
          const metrics: Record<string, number> = {};
          TASKS.forEach((t, i) => {
            metrics[t] = vals[i];
          });
          return {
            model: guardSnapshot(rawModel),
            score: +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2),
            date: DATE,
            metrics,
          };
        }),
      ),
      14,
    );
  },
};

export default board;
