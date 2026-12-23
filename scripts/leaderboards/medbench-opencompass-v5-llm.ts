import { periodBoard } from '../lib/boards/medbench-period.ts';

// Keep this five-dimension leaderboard apart from the 5.0 paper's CCR-LLM scores.
export default periodBoard('v5', 'medbench-opencompass-v5-llm',
  'MedBench reports an overall score out of 100 across five dimensions for the language model leaderboard in period v5.', {
    'Doubao-Seed-2.0-pro': 'seed-2-0-pro',
    'Grok-4.20 Beta': 'grok-4-20',
    'Gemini-3.1-Pro-Preview': 'gemini-3-1-pro',
    'GLM-5.1': 'glm-5-1',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'Kimi-K2.6': 'kimi-k2-6',
    'GPT-5.5': 'gpt-5-5',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Qwen3.7-Max-Preview': 'qwen3-7-max',
  });
