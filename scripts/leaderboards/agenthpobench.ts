import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2607.29626';
const PAPER_URL = 'https://arxiv.org/abs/2607.29626';

export default {
  benchmark: 'agenthpobench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from AgentHPOBench (arXiv:2607.29626, Table 2).',
  parts: {
    maa: { name: 'Mean Anchor Attainment (MAA)', group: 'Overall', unit: '%', better: 'higher' },
  },
  stats: {
    overallNorm: { name: 'Overall Bounded Normalized Score', unit: 'score', better: 'higher' },
    nlpNorm: { name: 'NLP Normalized Score', unit: 'score', better: 'higher' },
    cvNorm: { name: 'CV Normalized Score', unit: 'score', better: 'higher' },
    tsNorm: { name: 'Time Series Normalized Score', unit: 'score', better: 'higher' },
    graphNorm: { name: 'Graph Normalized Score', unit: 'score', better: 'higher' },
    rlNorm: { name: 'RL Normalized Score', unit: 'score', better: 'higher' },
    llmNorm: { name: 'LLM Normalized Score', unit: 'score', better: 'higher' },
    slNorm: { name: 'Supervised Learning Normalized Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Baseline Win Rate (BWR %, higher is better) across all 30 hyperparameter optimization tasks under the limited-budget protocol in Table 2 of the AgentHPOBench paper (arXiv:2607.29626), with Mean Anchor Attainment (MAA %) in parts and overall and per-domain bounded normalized scores in stats. Non-LLM HPO baselines (Random search, TPE, BOHB) are excluded. Pre-August 2026 DeepSeek-V4-Pro matches the April 2026 release.',
  aliases: {
    'Gemma2-2B': 'gemma-2-2b-it',
    'DeepSeek-R1-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'Qwen3-8B': 'qwen3-8b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Phi-4-14B': 'phi-4',
    'Qwen3-32B': 'qwen3-32b',
    'GLM-5.1': 'glm-5-1',
    'Kimi-2.6': 'kimi-k2-6',
    'GLM-4.7': 'glm-4-7',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'GPT-5.5': 'gpt-5-5',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Mean bounded normalized score\s+Overall metrics/i,
      /Table 2\s+AgentHPOBench results under/i,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:-?\d+\.\d+\s+){9}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = cleanCell(m[1]);
      if (/^(?:Random search|TPE|BOHB|Agent|Conventional|Open-weight|API)/i.test(model)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [nlpNorm, cvNorm, tsNorm, graphNorm, rlNorm, llmNorm, slNorm, overallNorm, bwr, maa] = nums;
      rows.push({
        model,
        score: bwr,
        metrics: {
          maa,
          overallNorm,
          nlpNorm,
          cvNorm,
          tsNorm,
          graphNorm,
          rlNorm,
          llmNorm,
          slNorm,
        },
      });
    }
    if (rows.length !== 12) throw new Error(`agenthpobench: expected 12 LLM agent rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
