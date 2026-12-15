import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'self-correction-bench',
  paper: '2507.02778',
  terms: 'Results from Table 3 of arXiv:2507.02778. The paper lists CC BY 4.0.',
  headline:
    'Table 3 compares macro-average accuracy for base models, base models with “Wait” appended, and reasoning models. The Qwen3 rows compare non-thinking and thinking modes.',
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '33bb8f99d72aea4a4228',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [2, 100],
      figureDigest: 'dd0338e96c985d96a6b3',
      names: { '3': 'Qwen3-14B', '4': 'Qwen3-32B', '5': 'Qwen3-30B-A3B', '6': 'Qwen3-235B-A22B' },
      settings: {
        '1': 'Base',
        '2': 'Base',
        '3': 'Non-thinking',
        '4': 'Non-thinking',
        '5': 'Non-thinking',
        '6': 'Non-thinking',
      },
    },
    {
      anchor: 'S4.T3',
      digest: '33bb8f99d72aea4a4228',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [3, 100],
      figureDigest: 'dd0338e96c985d96a6b3',
      names: { '3': 'Qwen3-14B', '4': 'Qwen3-32B', '5': 'Qwen3-30B-A3B', '6': 'Qwen3-235B-A22B' },
      settings: {
        '1': 'Append “Wait”',
        '2': 'Append “Wait”',
        '3': 'Non-thinking · append “Wait”',
        '4': 'Non-thinking · append “Wait”',
        '5': 'Non-thinking · append “Wait”',
        '6': 'Non-thinking · append “Wait”',
      },
    },
    {
      anchor: 'S4.T3',
      digest: '33bb8f99d72aea4a4228',
      rows: [1, 2, 3, 4, 5, 6],
      model: 1,
      score: [4, 100],
      figureDigest: 'dd0338e96c985d96a6b3',
      names: { '3': 'Qwen3-14B', '4': 'Qwen3-32B', '5': 'Qwen3-30B-A3B', '6': 'Qwen3-235B-A22B' },
      settings: { '1': 'Reasoning', '2': 'Reasoning', '3': 'Thinking', '4': 'Thinking', '5': 'Thinking', '6': 'Thinking' },
    },
  ],
});
