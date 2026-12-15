// Hebbia Financial Services Benchmark (2025): per-category average scores (0 to 100) transcribed from the
// official Hebbia evaluation whitepaper PDF linked from the announcement blog (pages 7 and 9).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PAGE = 'https://www.hebbia.com/blog/which-model-will-give-me-the-edge';
const PDF = 'https://assets.ctfassets.net/bn476u6z5acg/34yWKS2ROc7FF0kfCbnhZu/058d685a2b87ea7e3663a7c91fb31843/Hebbia_Who_Evaluates_the_Evaluator__Reaching_Autonomous_Consensus_on_Agentic_Outputs.pdf';

const board: Leaderboard = {
  benchmark: 'hebbia-financial-services-benchmark-2025',
  static: 'paper',
  url: PAGE,
  feed: `${PDF} (pages 7 and 9 bar charts, SHA-256 verified)`,
  headline: 'Average Score for Summarization (0 to 100), covering all 13 models evaluated in the Hebbia Financial Services Benchmark whitepaper, with Reasoning and Extraction subscores in parts.',
  terms: 'Public Hebbia blog and methodology whitepaper. Benchmark Almanac credits Hebbia and links the source.',
  aliases: {
    'GPT 5': 'gpt-5',
    'GPT 4.1': 'gpt-4-1',
    '4 Opus': 'claude-opus-4',
    '4 Sonnet': 'claude-sonnet-4',
    '3.7 Sonnet': 'claude-3-7-sonnet',
    'Grok 4': 'grok-4',
    'o3': 'o3',
    'o1': 'o1',
    'o3-mini': 'o3-mini',
  },
  parts: {
    reasoning: { name: 'Reasoning', group: 'Category', unit: 'score', better: 'higher', note: 'Hebbia omitted GPT o4 and o3-mini from Reasoning.' },
    dataExtraction: { name: 'Data extraction', group: 'Category', unit: 'score', better: 'higher' },
    termExtraction: { name: 'Term extraction', group: 'Category', unit: 'score', better: 'higher' },
    verbatimExtraction: { name: 'Verbatim extraction', group: 'Category', unit: 'score', better: 'higher' },
  },
  fetch: () =>
    chartRows(
      PDF,
      '0db09dc6c02949840a1a38ab3fb45422571e6330f4f475fcc53be3857bc2767f',
      [
        { model: 'GPT 5', score: 94.47, metrics: { reasoning: 95.86, dataExtraction: 100.0, termExtraction: 73.35, verbatimExtraction: 42.38 } },
        { model: 'o3', score: 94.09, metrics: { reasoning: 96.34, dataExtraction: 100.0, termExtraction: 80.0, verbatimExtraction: 80.0 } },
        { model: 'Grok 4', score: 91.95, metrics: { reasoning: 92.75, dataExtraction: 87.17, termExtraction: 80.0, verbatimExtraction: 100.0 } },
        { model: 'GPT 4.1', score: 91.26, metrics: { reasoning: 92.57, dataExtraction: 93.33, termExtraction: 100.0, verbatimExtraction: 99.98 } },
        { model: 'Gemini 2.5 Pro (snapshot unspecified)', score: 90.54, metrics: { reasoning: 86.86, dataExtraction: 80.0, termExtraction: 78.99, verbatimExtraction: 40.03 } },
        { model: 'GPT o4 (snapshot unspecified)', score: 90.46, metrics: { dataExtraction: 99.2, termExtraction: 86.67, verbatimExtraction: 74.62 } },
        { model: '4 Opus', score: 90.39, metrics: { reasoning: 92.9, dataExtraction: 93.32, termExtraction: 100.0, verbatimExtraction: 100.0 } },
        { model: 'o1', score: 87.77, metrics: { reasoning: 85.04, dataExtraction: 100.0, termExtraction: 81.21, verbatimExtraction: 100.0 } },
        { model: '4 Sonnet', score: 87.69, metrics: { reasoning: 94.06, dataExtraction: 93.31, termExtraction: 93.33, verbatimExtraction: 100.0 } },
        { model: '3.7 Sonnet', score: 87.65, metrics: { reasoning: 90.45, dataExtraction: 100.0, termExtraction: 93.43, verbatimExtraction: 79.96 } },
        { model: 'GPT-4o (snapshot unspecified)', score: 86.81, metrics: { reasoning: 90.86, dataExtraction: 86.27, termExtraction: 79.84, verbatimExtraction: 100.0 } },
        { model: 'o3-mini', score: 86.23, metrics: { dataExtraction: 86.67, termExtraction: 60.63, verbatimExtraction: 100.0 } },
        { model: 'Claude 3.5 Sonnet (snapshot unspecified)', score: 85.15, metrics: { reasoning: 91.09, dataExtraction: 93.33, termExtraction: 100.0, verbatimExtraction: 41.12 } },
      ],
    ),
};

export default board;
