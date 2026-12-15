import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact Hugging Face model checkpoints from Appendix Table 16 of the paper
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-R1-7b': 'DeepSeek-R1-Distill-Qwen-7B',
  'DeepSeek-R1-32b': 'DeepSeek-R1-Distill-Qwen-32B',
  'Llama-3.1-8b': 'Llama-3.1-8B-Instruct',
  'Llama-3.3-70b': 'Llama 3.3 70B Instruct',
  'Mistral-7b': 'Mistral-7B-Instruct-v0.3',
  'Mistral-22b': 'Mistral Small v24.09',
  'Mixtral-8x7b': 'Mixtral-8x7B-Instruct-v0.1',
  'Qwen3-4b': 'Qwen3-4B',
  'Qwen3-32b': 'Qwen3-32B',
  'Phi-3.5-MoE-7.6b': 'Phi-mini-MoE-instruct',
  'GPT-4.1': 'GPT-4.1',
};

const board: Leaderboard = {
  benchmark: 'argbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1099/',
  feed: 'https://aclanthology.org/2026.findings-acl.1099.pdf',
  terms: 'Table 2 from the ArgBench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Macro-averaged score across all five computational argumentation skills and 46 tasks in the prompting evaluation on ArgBench.',
  parts: {
    mining: { name: 'Argument Mining', group: 'Skill' },
    perspective: { name: 'Perspective Assessment', group: 'Skill' },
    quality: { name: 'Argument Quality', group: 'Skill' },
    reasoning: { name: 'Argument Reasoning', group: 'Skill' },
    generation: { name: 'Argument Generation', group: 'Skill' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /LLM\s+Prompt\s+Mining\s+Perspective/, /Table\s+2:\s*Results for prompting setup/, 5000);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:([A-Za-z][A-Za-z0-9.-]+)\s+)?(Zero-shot|Few-shot|Chain-of-thought)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/i,
      );
      if (!m) continue;
      if (m[1]) currentModel = cleanCell(m[1]);
      if (!currentModel) continue;
      const setting = m[2].toLowerCase();
      const [mining, perspective, quality, reasoning, generation, macro] = m.slice(3).map(Number);
      rows.push({
        model: MODEL_MAP[currentModel] ?? guardSnapshot(currentModel),
        setting,
        score: macro,
        metrics: { mining, perspective, quality, reasoning, generation },
      });
    }

    if (rows.length < 33) throw new Error(`ArgBench Table 2 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
