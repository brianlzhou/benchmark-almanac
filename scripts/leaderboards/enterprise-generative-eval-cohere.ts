import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const ARXIV = '2504.00698';
const PDF_URL = `https://arxiv.org/pdf/${ARXIV}`;

// Table 18 of Cohere (2025), "Command A: An Enterprise-Ready Large Language Model"
// (arXiv:2504.00698): Enterprise generative evaluation pass rate (%) across 22 tasks.
export default {
  benchmark: 'enterprise-generative-eval-cohere',
  static: 'paper',
  headline: 'Enterprise generative evaluation pass rate (%) across 22 tasks from Table 18 of the Command A report (arXiv:2504.00698).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: PDF_URL,
  terms: 'Evaluation scores reported in Table 18 of arXiv:2504.00698 (Cohere, 2025).',
  aliases: {
    'Command A': 'cohere-command-a',
    'Command R+ Refresh': 'command-r-plus',
    'Claude 3.5 Sonnet v2': 'claude-3-5-sonnet-october-2024',
    'DeepSeek V3': 'deepseek-v3',
    'Llama 3.3 70B Instruct': 'llama-3-3-70b-instruct',
    'Llama 3.1 405B Instruct': 'llama-3-1-405b',
    'Command R7B': 'command-r7b-12-2024',
    'Gemma 2 9B': 'gemma-2-9b',
    'Llama 3.1 8B': 'llama-3-1-8b',
  },
  async fetch() {
    const text = await pdfText(PDF_URL);
    const lines = text.split('\n');
    const capIdx = lines.findIndex((l) => /Table 18:\s+Enterprise generative evaluation/.test(l));
    if (capIdx < 0) throw new Error('enterprise-generative-eval-cohere: Table 18 caption not found');

    const rows: LeaderboardRow[] = [];
    for (let i = Math.max(0, capIdx - 16); i < capIdx; i++) {
      const m = lines[i].match(/^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s{2,}(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = m[1].trim();
      const model = rawName === 'GPT-4o' ? 'GPT-4o (snapshot unspecified)' : rawName;
      rows.push({ model, score: Number(m[2]) });
    }
    if (rows.length !== 10) throw new Error(`enterprise-generative-eval-cohere: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
