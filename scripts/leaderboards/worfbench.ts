// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'worfbench',
  paper: '2410.07869',
  terms: 'Results from Table 1, Table 5 of arXiv:2410.07869. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports mean workflow graph F1 across four task families, alongside mean node chain F1. Table 5 tests edge prediction with the gold node chain supplied. The main evaluation uses two examples.',
  aliases: { 'claude-3.5-sonnet-1022': 'claude-3-5-sonnet-october-2024', 'Llama-2-13b-chat-hf': 'llama-2-chat-13b' },
  parts: {
    functionCall: { name: 'Function call', unit: '%', better: 'higher' },
    problemSolving: { name: 'Problem-solving', unit: '%', better: 'higher' },
    embodied: { name: 'Embodied', unit: '%', better: 'higher' },
    openGrounded: { name: 'Open-grounded', unit: '%', better: 'higher' },
  },
  stats: {
    functionCallChainF1: { name: 'Function call chain F1', unit: '%', better: 'higher' },
    problemSolvingChainF1: { name: 'Problem-solving chain F1', unit: '%', better: 'higher' },
    embodiedChainF1: { name: 'Embodied chain F1', unit: '%', better: 'higher' },
    openGroundedChainF1: { name: 'Open-grounded chain F1', unit: '%', better: 'higher' },
    averageChainF1: { name: 'Average chain F1', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: 'bdc9be31b6232aa675a8',
      rows: [3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
      model: 0,
      score: 10,
      figureDigest: '271bf8e8553a81cd442e',
      names: {
        '3': 'claude-3.5-sonnet-1022',
        '4': 'gpt-3.5-turbo-0125',
        '5': 'gpt-4-turbo-2024-04-09',
        '6': 'o1-preview',
        '8': 'glm-4-9b-chat',
        '9': 'Phi-3-small-128k-instruct',
        '10': 'Meta-Llama-3.1-8B-Instruct',
        '11': 'Mistral-7B-Instruct-v0.2',
        '12': 'Qwen2-7B-Instruct',
        '13': 'internlm2.5-7b-chat',
        '14': 'Llama-2-13b-chat-hf',
        '15': 'WizardLM-13B-V1.2',
        '16': 'vicuna-13b-v1.5',
        '17': 'Qwen1.5-14B-Chat',
        '18': 'Phi-3-medium-128k-instruct',
        '19': 'WizardLM-70B-V1.0',
        '20': 'Mixtral-8x7B-Instruct-v0.1',
        '21': 'Meta-Llama-3.1-70B-Instruct',
        '22': 'Qwen2-72B-Instruct',
      },
      setting: 'Two-shot',
      weightRows: {
        '3': false,
        '4': false,
        '5': false,
        '6': false,
        '8': true,
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
        '15': true,
        '16': true,
        '17': true,
        '18': true,
        '19': true,
        '20': true,
        '21': true,
        '22': true,
      },
      metrics: {
        functionCall: 2,
        problemSolving: 4,
        embodied: 6,
        openGrounded: 8,
        functionCallChainF1: 1,
        problemSolvingChainF1: 3,
        embodiedChainF1: 5,
        openGroundedChainF1: 7,
        averageChainF1: 9,
      },
    },
    {
      anchor: 'A1.T5',
      digest: 'c219c2db2a89207ec810',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 10,
      figureDigest: 'b530c3d3a52a85c158ec',
      names: {
        '2': 'claude-3.5-sonnet-1022',
        '3': 'gpt-4-turbo-2024-04-09',
        '4': 'Qwen2-7B-Instruct',
        '5': 'internlm2.5-7b-chat',
        '6': 'Qwen1.5-14B-Chat',
        '7': 'Phi-3-medium-128k-instruct',
        '8': 'Meta-Llama-3.1-70B-Instruct',
        '9': 'Qwen2-72B-Instruct',
      },
      setting: 'Gold node chain supplied',
      metrics: { functionCall: 2, problemSolving: 4, embodied: 6, openGrounded: 8 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S3.SS1.p1.1': 'c3eea674d523a138391f' };
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
