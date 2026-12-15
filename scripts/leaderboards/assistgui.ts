import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'assistgui',
  paper: '2312.13108',
  terms: 'Results from Table 1 of arXiv:2312.13108. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the success rate on all 100 AssistGUI tasks. CoT and ReAct use the GUI parser with video subtitles. The Actor-Critic Embodied Agent (ACE) adds planning and feedback. All three use GPT-4-0613.',
  harnesses: 'system',
  parts: {
    design: { name: 'Design', unit: '%', better: 'higher', group: 'Task type' },
    office: { name: 'Office', unit: '%', better: 'higher', group: 'Task type' },
    widget: { name: 'Widget', unit: '%', better: 'higher', group: 'Task type' },
    systemSettings: { name: 'System settings', unit: '%', better: 'higher', group: 'Task type' },
    fileManipulation: { name: 'File manipulation', unit: '%', better: 'higher', group: 'Task type' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'caddd63482ca2f020e53',
      rows: [1, 2, 3],
      model: 0,
      score: 6,
      figureDigest: '90e8a4cd1c6d54680cd4',
      names: { '1': 'gpt-4-0613', '2': 'gpt-4-0613', '3': 'gpt-4-0613' },
      harnessNames: { '1': 'CoT', '2': 'ReAct', '3': 'ACE' },
      metrics: { design: 1, office: 2, widget: 3, systemSettings: 4, fileManipulation: 5 },
    },
  ],
});
