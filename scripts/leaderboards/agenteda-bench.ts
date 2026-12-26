import { electronicsBoard, part } from '../lib/boards/sii-electronics.ts';

// AgentEDA-Bench, December 24. The paper gives the profiles on page 6 and workflow exceptions on page 35.
// Table 6 (page 24) reports all six families. The website combines cell libraries and process ports and omits two other families.
export default electronicsBoard('eda', 'ceb18d124e9f5418b3520739411de372f8f93013f176401c91a06833cbd6472c', {
  'Claude Opus 5.6': ['claude-opus-5-6', 'Claude Code', 'medium effort'],
  'GPT 6.3 Astra': ['gpt-6-3-astra', 'Codex', 'high effort'],
  'GPT 6.2 Astra': ['gpt-6-2-astra', 'Codex', 'high effort'],
  'Claude Fable 5.2': ['claude-fable-5-2', 'Claude Code', 'medium effort · 59 Harbor results and 41 earlier results'],
  'Gemini 4 Neon': ['gemini-4-neon', 'Antigravity CLI', 'high effort'],
  'DeepSeek v4.1 Flash 1214': ['deepseek-v4-1-flash-1214', 'Claude Code', 'high effort'],
  'DeepSeek v4.1 Flash 1017': ['deepseek-v4-1-flash-1017', 'Claude Code', 'high effort · one default-effort record'],
  'GPT 6 Luna': ['gpt-6-luna', 'Codex', 'high effort'],
}, {
  benchmark: 'agenteda-bench',
  headline: 'All 100 selected hard tasks, one final decision per agent and task. A pass requires every mandatory requirement.',
  stats: { mean: { name: 'Mean partial-credit score', unit: '%', better: 'higher' } },
  parts: { chip: part('Chip designs, of 32'), generators: part('Circuit generators, of 31'), libraries: part('Libraries and ports, of 20') },
});
