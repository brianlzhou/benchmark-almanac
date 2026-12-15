import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const ARXIV = '2504.00698';
const PDF_URL = `https://arxiv.org/pdf/${ARXIV}`;

const GUARD_UNSPECIFIED: Record<string, string> = {
  'Claude 3.5 Sonnet': 'Claude 3.5 Sonnet (snapshot unspecified)',
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Mistral Large Latest': 'Mistral Large Latest (snapshot unspecified)',
  'Gemini 2.0 Flash': 'Gemini 2.0 Flash (snapshot unspecified)',
};

export default {
  benchmark: 'safety-modes-cohere',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: PDF_URL,
  terms: 'Evaluation scores reported in Table 27 of arXiv:2504.00698 (Cohere, 2025).',
  headline: 'Plain unweighted mean of Contextual and Strict safety mode accuracy (%) from Table 27 of the Command A report (arXiv:2504.00698), with over-refusal rates in stats.',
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
    contextualAcc: 'Contextual mode accuracy',
    strictAcc: 'Strict mode accuracy',
  },
  stats: {
    contextualOverRefusal: { name: 'Contextual mode over-refusal rate', unit: '%', better: 'lower' },
    strictOverRefusal: { name: 'Strict mode over-refusal rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const lines = text.split('\n');
    const capIdx = lines.findIndex((l) => /Table 27:\s+Safety mode performance/.test(l));
    if (capIdx < 0) throw new Error('safety-modes-cohere: Table 27 caption not found');

    const rows: LeaderboardRow[] = [];
    for (let i = Math.max(0, capIdx - 22); i < capIdx; i++) {
      const m = lines[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      const model = GUARD_UNSPECIFIED[raw] ?? raw;
      const cOr = Number(m[2]);
      const cAcc = Number(m[3]);
      const sOr = Number(m[4]);
      const sAcc = Number(m[5]);
      const meanAcc = Math.round(((cAcc + sAcc) / 2) * 100) / 100;
      rows.push({
        model,
        score: meanAcc,
        metrics: {
          contextualAcc: cAcc,
          strictAcc: sAcc,
          contextualOverRefusal: cOr,
          strictOverRefusal: sOr,
        },
      });
    }
    if (rows.length !== 15) throw new Error(`safety-modes-cohere: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
