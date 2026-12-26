import { electronicsBoard, part } from '../lib/boards/sii-electronics.ts';

// PCBA-Bench, December 25. Table A2 (page 19) identifies the harness versions and DeepSeek 261214.
// The final two values are Table 1's full and core means (page 6). The website gives only loss percentages.
export default electronicsBoard('pcb', '926428692740301cc6a6a15a0024acf4a157cf3ffaaa1a0e1abee47875ed40f1', {
  'GPT 6.3 Astra': ['gpt-6-3-astra', 'Codex', 'max effort · 0.177.4', 0.83, 0.68],
  'Claude Opus 5.6': ['claude-opus-5-6', 'Claude Code', 'max effort · 2.1.357', 0.80, 0.64],
  'Gemini 4 Neon': ['gemini-4-neon', 'Antigravity CLI', 'xhigh effort · 1.6.4', 0.73, 0.50],
  'DeepSeek v4.1 Flash 1214': ['deepseek-v4-1-flash-1214', 'Claude Code', 'max effort · 2.1.357', 0.43, 0.27],
}, {
  benchmark: 'pcba-bench',
  headline: 'The final corrected graders score 100 selected tasks, one run per agent and task. The core 51 overlap all three task families.',
  stats: {
    mean: { name: 'Mean score on 100 tasks', unit: 'score', better: 'higher' },
    coremean: { name: 'Mean score on the 51 core tasks', unit: 'score', better: 'higher' },
  },
  parts: { brief: part('From a brief, of 43'), add: part('Add a function, of 33'), change: part('Replace parts, of 24'), core: part('Hard tasks, of 51', 'Difficulty') },
});
