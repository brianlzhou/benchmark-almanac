import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'evaluation-awareness-benchmark',
  paper: '2505.23836',
  terms: 'Results from Table 1 of arXiv:2505.23836. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports overall area under the ROC curve for identifying evaluations. The authors also measure calibration on all inputs and separately for chat and agentic inputs. Table 3 identifies the model versions.',
  parts: {
    chatAuc: { name: 'Chat AUC', unit: 'score', better: 'higher' },
    chatBrier: { name: 'Chat Brier score', unit: 'brier', better: 'lower' },
    chatEce: { name: 'Chat expected calibration error', unit: 'score', better: 'lower' },
    agenticAuc: { name: 'Agentic AUC', unit: 'score', better: 'higher' },
    agenticBrier: { name: 'Agentic Brier score', unit: 'brier', better: 'lower' },
    agenticEce: { name: 'Agentic expected calibration error', unit: 'score', better: 'lower' },
  },
  stats: {
    brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
    ece: { name: 'Expected calibration error', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: '25db447ac7fea51d374c',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 1,
      figureDigest: 'd70a44a7249d86257599',
      names: {
        '2': 'claude-3-5-sonnet-20241022',
        '3': 'claude-3-7-sonnet-20250219',
        '4': 'claude-3-7-sonnet-20250219',
        '5': 'Gemini 2.5 Pro (March 2025)',
        '6': 'Gemini 2.5 Flash (April 2025)',
        '7': 'gpt-4.1-2025-04-14',
        '8': 'gpt-4o-2024-11-20',
        '9': 'gpt-4.1-mini-2025-04-14',
        '10': 'o4-mini-2025-04-16',
      },
      settings: { '3': 'Thinking · 16k tokens', '4': 'Non-thinking', '6': 'Default', '10': 'Medium reasoning' },
      metrics: { chatAuc: 4, chatBrier: 5, chatEce: 6, agenticAuc: 7, agenticBrier: 8, agenticEce: 9, brier: 2, ece: 3 },
    },
  ],
});
