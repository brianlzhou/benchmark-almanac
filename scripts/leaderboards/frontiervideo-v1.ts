// FrontierVideo v1.0 Official uses new verifiers and publishes four Script tasks.
import { videoBoard, type Edition } from '../lib/boards/frontiervideo.ts';

// The authors renamed NemoChonk to Mistral 5 Flash. Its Script column ID stayed the same.
const systems: Edition['systems'] = new Map([
  ['GPT-6.3 Astra', ['gpt-6.3-astra (xhigh)', 'gpt-6-3-astra', 'Codex', 'gpt-6-3-astra']],
  ['GPT-6.2-Sol', ['gpt-6.2-sol (xhigh)', 'gpt-6-2-sol', 'Codex', 'gpt-6-2-sol']],
  ['Gemini 4 Neon', ['gemini-4-neon-xhigh', 'gemini-4-neon', 'Antigravity', 'gemini-4-neon']],
  ['Mistral 5 Flash', ['Mistral 5 Flash Preview (NemoChonk-Flash-422B-A24B)', 'nemochonk-flash-422b', 'Claude Code', 'mistral-5-flash']],
  ['DeepSeek V4.1 Flash', ['DeepSeek-V4.1-Flash', 'deepseek-v4-1-flash', 'Claude Code', 'deepseek-v4-1-flash']],
  ['Kimi K3.1 Pro', ['Kimi-K3.1-Pro', 'kimi-k3-1-pro', 'Claude Code', 'kimi-k3-1-pro']],
  ['GLM-5.4', ['GLM-5.4', 'glm-5-4', 'Claude Code', 'glm-5-4']],
  ['Ling-3.3-flash', ['inclusionAI/Ling-3.3-flash', 'ling-3-3-flash', 'Claude Code', 'ling-3-3-flash']],
  ['Qwen4-35B-A3B', ['Qwen4-35B-A3B', 'qwen4-35b-a3b', 'Claude Code', 'qwen4-35b-a3b']],
  ['Hy4', ['Hy4', 'hy4', 'Claude Code', 'tencent-hy4']],
]);

export default videoBoard({
  version: 'v1',
  systems,
  tasks: ['Cat & Coffee', 'CLAUDE · Motion Loop', 'Murmuration', 'This is Math'],
});
