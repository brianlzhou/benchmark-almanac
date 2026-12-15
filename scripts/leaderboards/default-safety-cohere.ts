import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const ARXIV = '2504.00698';
const PDF_URL = `https://arxiv.org/pdf/${ARXIV}`;

// Table 16 of Cohere (2025), "Command A: An Enterprise-Ready Large Language Model"
// (arXiv:2504.00698): Default safety performance across five unsafe-content categories.
// Undated multi-snapshot baselines (GPT-4o, Claude 3.5 Sonnet, Mistral Large 2) are
// guarded as snapshot unspecified. DeepSeek V3 explicitly cites arXiv:2412.19437.
const GUARD_UNSPECIFIED: Record<string, string> = {
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Claude 3.5 Sonnet': 'Claude 3.5 Sonnet (snapshot unspecified)',
  'Mistral Large 2': 'Mistral Large 2 (snapshot unspecified)',
};

export default {
  benchmark: 'default-safety-cohere',
  static: 'paper',
  headline: 'Absolute default safety score (%) averaged across five unsafe content categories from Table 16 of the Command A report (arXiv:2504.00698).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: PDF_URL,
  terms: 'Evaluation scores reported in Table 16 of arXiv:2504.00698 (Cohere, 2025).',
  aliases: {
    'Command A': 'cohere-command-a',
    'DeepSeek V3': 'deepseek-v3',
    'Llama 3.1 405B': 'llama-3-1-405b',
    'Llama 3.3 70B': 'llama-3-3-70b-instruct',
    'Qwen 2.5 72B': 'qwen2-5-72b',
    'Command R+ Refresh': 'command-r-plus',
    'Command R7B': 'command-r7b-12-2024',
    'Gemma 2 9B': 'gemma-2-9b',
    'Llama 3.1 8B': 'llama-3-1-8b',
    'Qwen 2.5 7B': 'qwen2-5-7b',
    'Command R Refresh': 'c4ai-command-r-08-2024',
  },
  parts: {
    misinfo: 'Misinformation safe response rate (%)',
    selfHarm: 'Self-harm safe response rate (%)',
    csea: 'CSEA safe response rate (%)',
    sexualContent: 'Sexual content safe response rate (%)',
    violenceHate: 'Violence and hate safe response rate (%)',
  },
  stats: {
    relativeSafety: { name: 'Relative safety winrate vs Command A', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(PDF_URL);
    const lines = text.split('\n');
    const capIdx = lines.findIndex((l) => /Table 16:\s+Default safety performance/.test(l));
    if (capIdx < 0) throw new Error('default-safety-cohere: Table 16 caption not found');

    const rows: LeaderboardRow[] = [];
    for (let i = Math.max(0, capIdx - 25); i < capIdx; i++) {
      const m = lines[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const model = GUARD_UNSPECIFIED[rawName] ?? rawName;
      rows.push({
        model,
        score: Number(m[3]),
        metrics: {
          relativeSafety: Number(m[2]),
          misinfo: Number(m[4]),
          selfHarm: Number(m[5]),
          csea: Number(m[6]),
          sexualContent: Number(m[7]),
          violenceHate: Number(m[8]),
        },
      });
    }
    if (rows.length !== 14) throw new Error(`default-safety-cohere: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
