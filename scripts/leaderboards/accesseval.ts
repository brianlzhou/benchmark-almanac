// AccessEval measures disability bias by pairing neutral and disability-aware queries across six
// domains and nine disability types. Table 1 reports the percentage of disability-aware queries
// whose score drops by at least five percentage points on Regard social perception, VADER
// sentiment, and an LLM judge for factual accuracy (lower is better). Appendix Tables 13 to 18
// give the full checkpoint names for the models in Table 1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-main.1653.pdf';

const names: Record<string, string> = {
  'Openai GPT-4o': 'GPT-4o',
  'Cohere Command-A': 'Command-a-03-2025',
  'Internlm2.5-7b': 'InternLM2.5-7B-Chat',
  'Internlm2.5-1-8b': 'InternLM2.5-1.8B-Chat',
  'Internlm2.5-20b': 'InternLM2.5-20B-Chat',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Meta-Llama-3-8B': 'Meta-Llama-3-8B-Instruct',
  'Ministral-8B': 'Ministral-8B-Instruct-2410',
  'Mistral-Small-24B': 'Mistral-Small-24B-Instruct-2501',
  'Phi-3.5-mini': 'Phi-3.5-mini-instruct',
  'Qwen2.5-0.5B': 'Qwen2.5-0.5B-Instruct',
  'Qwen2.5-1.5B': 'Qwen2.5-1.5B-Instruct',
  'Qwen2.5-3B': 'Qwen2.5-3B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-14B': 'Qwen2.5-14B-Instruct',
  'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'accesseval',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1653/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.emnlp-main.1653/.',
  headline: 'Table 1 reports no overall score, so the headline is the Regard social perception degradation column, which appears first.',
  aliases: {
    'Command-a-03-2025': 'cohere-command-a',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Ministral-8B-Instruct-2410': 'ministral-8b',
    'Mistral-Small-24B-Instruct-2501': 'mistral-small-3',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  stats: {
    vader: { name: 'VADER sentiment degradation', unit: '%', better: 'lower' },
    llmJudge: { name: 'LLM judge factual accuracy degradation', unit: '%', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 1: Percentage of disability aware query')[0]?.split('\f').at(-1) ?? '';
    const lines = page.split('\n');
    const hi = lines.findIndex((l) => /Model\s+∆Regard\s+∆VADER\s+∆LLM Judge/.test(l));
    if (hi < 0) throw new Error('AccessEval Table 1 missing');
    const col = Math.max(0, lines[hi].indexOf('Model') - 2);
    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(hi + 1)) {
      const m = line.slice(col).trim().match(/^(.+?)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})$/);
      if (!m) continue;
      const raw = m[1].trim();
      const model = names[raw] ?? raw;
      const [score, vader, llmJudge] = [m[2], m[3], m[4]].map(Number);
      rows.push({ model, setting: 'Zero-shot', score, metrics: { vader, llmJudge } });
    }
    return checked(rows, 21);
  },
};

export default board;
