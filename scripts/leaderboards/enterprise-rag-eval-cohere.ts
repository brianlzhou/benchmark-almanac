import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const ARXIV = '2504.00698';
const PDF_URL = `https://arxiv.org/pdf/${ARXIV}`;

// Tables 19 and 20 of Cohere (2025), "Command A: An Enterprise-Ready Large Language Model"
// (arXiv:2504.00698): Enterprise RAG Llama Index Correctness (1-5) and Answerable/Unanswerable Acc (%).
export default {
  benchmark: 'enterprise-rag-eval-cohere',
  static: 'paper',
  headline: 'Enterprise RAG average Llama Index Correctness score (1 to 5 scale) from Table 19 of the Command A report (arXiv:2504.00698).',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: PDF_URL,
  terms: 'Evaluation scores reported in Tables 19 and 20 of arXiv:2504.00698 (Cohere, 2025).',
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
  parts: {
    workplacePolicies: 'Workplace Policies QA correctness (1 to 5)',
    technical: 'Technical QA correctness (1 to 5)',
  },
  stats: {
    answerableAcc: { name: 'Answerable question accuracy', unit: '%', better: 'higher' },
    unanswerableAcc: { name: 'Unanswerable question accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(PDF_URL);
    const lines = text.split('\n');
    const cap19 = lines.findIndex((l) => /Table 19:\s+Enterprise RAG evaluation/.test(l));
    const cap20 = lines.findIndex((l) => /Table 20:\s+Enterprise RAG Answerable/.test(l));
    if (cap19 < 0 || cap20 < 0) throw new Error('enterprise-rag-eval-cohere: Table 19 or 20 not found');

    const accMap = new Map<string, { ans: number; unans: number }>();
    for (let i = Math.max(0, cap20 - 15); i < cap20; i++) {
      const m = lines[i].match(/^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s{2,}(\d+(?:\.\d+)?)\s{2,}(\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      accMap.set(m[1].trim(), { ans: Number(m[2]), unans: Number(m[3]) });
    }

    const rows: LeaderboardRow[] = [];
    for (let i = Math.max(0, cap19 - 15); i < cap19; i++) {
      const m = lines[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s{2,}(\d+\.\d+)\s{2,}(\d+\.\d+)\s{2,}(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const rawName = m[1].trim();
      const model = rawName === 'GPT-4o' ? 'GPT-4o (snapshot unspecified)' : rawName;
      const metrics: Record<string, number> = {
        workplacePolicies: Number(m[2]),
        technical: Number(m[3]),
      };
      const acc = accMap.get(rawName);
      if (acc) {
        metrics.answerableAcc = acc.ans;
        metrics.unanswerableAcc = acc.unans;
      }
      rows.push({ model, score: Number(m[4]), metrics });
    }
    if (rows.length !== 10) throw new Error(`enterprise-rag-eval-cohere: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
