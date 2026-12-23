import { periodBoard } from '../lib/boards/medbench-period.ts';

// v6 is the public leaderboard period. It does not identify a paper edition.
// The dated Doubao checkpoint lacks an exact catalog match.
export default periodBoard('v6', 'medbench-opencompass-v6-llm',
  'The December 2026 leaderboard reports an overall score out of 100 across five dimensions. Self-test submissions appear separately.', {
    'Claude Fable 5.2': 'claude-fable-5-2',
    'Qwen4-Max': 'qwen4-max',
    'Kimi K3.1 Pro': 'kimi-k3-1-pro',
    'GPT-6.1 Sol': 'gpt-6-1-sol',
    'GLM-5.3-Flash': 'glm-5-3-flash',
    'DeepSeek-V4.1-Flash-1017': 'deepseek-v4-1-flash-1017',
    'Grok 4.7': 'grok-4-7',
  });
