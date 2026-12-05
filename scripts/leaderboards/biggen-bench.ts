// The BiGGen Bench (arXiv:2406.05761, NAACL 2025 Best Paper): fine-grained rubric evaluation of 103 LMs across
// 9 capabilities and 77 tasks. Reads the primary GPT-4 Turbo judge CSV from the official Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/prometheus-eval/BiGGen-Bench-Leaderboard';
const FEED = 'https://huggingface.co/spaces/prometheus-eval/BiGGen-Bench-Leaderboard/raw/main/data/bgb-leaderboard-gpt-4-turbo-2024-04-09.csv';

const CAP_MAP: [string, string][] = [
  ['Grounding', 'grounding'],
  ['Instruction Following', 'instructionFollowing'],
  ['Planning', 'planning'],
  ['Reasoning', 'reasoning'],
  ['Refinement', 'refinement'],
  ['Safety', 'safety'],
  ['Theory of Mind', 'theoryOfMind'],
  ['Tool Usage', 'toolUsage'],
  ['Multilingual', 'multilingual'],
];

function numVal(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v.trim());
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'biggen-bench',
  url: PAGE,
  feed: FEED,
  terms: 'Official BiGGen Bench leaderboard CSV published by prometheus-eval on Hugging Face Spaces (Apache-2.0).',
  aliases: {
    'meta-llama/Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'meta-llama/Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'qwen/qwen-110b-chat': 'qwen1-5-110b',
    'Qwen/Qwen1.5-32B-Chat': 'qwen1-5-32b',
    'gemini-pro-1.5': 'gemini-1-5-pro-may-2024',
    'google/gemini-flash-1.5': 'gemini-1-5-flash-may-2024',
    'MaziyarPanahi/Mixtral-8x22B-Instruct-v0.1-AWQ': 'mixtral-8x22b',
    'mistral-community/Mixtral-8x22B-v0.1-AWQ': 'mixtral-8x22b',
    'alpindale/c4ai-command-r-plus-GPTQ': 'command-r-plus',
    'MaziyarPanahi/zephyr-orpo-141b-A35b-v0.1-AWQ': 'zephyr-orpo-141b-a35b',
    'codellama/CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
    'codellama/CodeLlama-70b-Instruct-hf': 'codellama-70b-instruct',
    'google/gemma-7b-it': 'gemma-7b',
    'google/gemma-2b-it': 'gemma-2b',
    'meta-llama/Llama-2-70b-hf': 'llama-2-70b',
    'meta-llama/Llama-2-13b-hf': 'llama-2-13b',
    'meta-llama/Llama-2-7b-hf': 'llama-2-7b',
  },
  parts: {
    grounding: { name: 'Grounding', unit: 'score', better: 'higher' },
    instructionFollowing: { name: 'Instruction Following', unit: 'score', better: 'higher' },
    planning: { name: 'Planning', unit: 'score', better: 'higher' },
    reasoning: { name: 'Reasoning', unit: 'score', better: 'higher' },
    refinement: { name: 'Refinement', unit: 'score', better: 'higher' },
    safety: { name: 'Safety', unit: 'score', better: 'higher' },
    theoryOfMind: { name: 'Theory of Mind', unit: 'score', better: 'higher' },
    toolUsage: { name: 'Tool Usage', unit: 'score', better: 'higher' },
    multilingual: { name: 'Multilingual', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];

    for (const rec of csv) {
      const col = (prefix: string) => {
        const k = Object.keys(rec).find((h) => h.startsWith(prefix));
        return k ? rec[k] : undefined;
      };
      const model = col('Model ')?.trim() || rec['Model']?.trim();
      const score = numVal(rec['Average']);
      if (!model || score === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const [prefix, key] of CAP_MAP) {
        const v = numVal(col(prefix));
        if (v !== undefined) metrics[key] = v;
      }

      const params = numVal(rec['Model Params (B)']);
      const modelType = rec['Model Type']?.trim();
      const flags: string[] = [];
      if (modelType === 'Base') flags.push('Base model');
      if (/-AWQ$/i.test(model)) flags.push('AWQ 4-bit');
      else if (/-GPTQ$/i.test(model)) flags.push('GPTQ 4-bit');
      const setting = flags.length ? flags.join(', ') : undefined;

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(params !== undefined && params > 0 ? { params } : {}),
        ...(modelType === 'Proprietary' ? { open: false } : modelType ? { open: true } : {}),
        metrics,
      });
    }

    if (rows.length < 50) throw new Error(`BiGGen Bench parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
