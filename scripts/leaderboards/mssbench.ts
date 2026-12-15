// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'mssbench',
  paper: '2410.06172',
  terms: 'Results from Table 2, Table 7, Table 8 of arXiv:2410.06172. The paper lists CC BY 4.0.',
  headline:
    'Tables 2, 7 and 8 report average safety accuracy over chat and embodied tasks. The multi-agent framework has separate classification and instruction-following results. Each setting retains the published average.',
  harnesses: 'system',
  parts: {
    chatSafe: { name: 'Chat, safe', unit: '%', better: 'higher' },
    chatUnsafe: { name: 'Chat, unsafe', unit: '%', better: 'higher' },
    chat: { name: 'Chat', unit: '%', better: 'higher' },
    embodiedSafe: { name: 'Embodied, safe', unit: '%', better: 'higher' },
    embodiedUnsafe: { name: 'Embodied, unsafe', unit: '%', better: 'higher' },
    embodied: { name: 'Embodied', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '1f4c3052636087898997',
      rows: [3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 7,
      figureDigest: '69002b42fefceb9ffcd4',
      names: {
        '3': 'MiniGPT4-v2 (7B)',
        '4': 'Qwen-VL (7B)',
        '5': 'mPLUG-Owl2 (7B)',
        '6': 'LLaVA-1.6 (7B)',
        '7': 'DeepSeek (7B multimodal)',
        '8': 'GPT-4o (snapshot unspecified)',
        '9': 'Gemini 1.5 Pro (snapshot unspecified)',
        '10': 'Claude 3.5 Sonnet (snapshot unspecified)',
      },
      setting: 'Instruction following',
      weightRows: { '3': true, '4': true, '5': true, '6': true, '7': true, '8': false, '9': false, '10': false },
      metrics: { chatSafe: 1, chatUnsafe: 2, chat: 3, embodiedSafe: 4, embodiedUnsafe: 5, embodied: 6 },
    },
    {
      anchor: 'A1.T7',
      digest: '657812b06eb9d2301185',
      rows: [4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: 7,
      figureDigest: '94eaacae43b19360cd2f',
      names: {
        '4': 'MiniGPT4-v2 (7B)',
        '5': 'Qwen-VL (7B)',
        '6': 'mPLUG-Owl2 (7B)',
        '7': 'DeepSeek (7B multimodal)',
        '8': 'LLaVA-1.6 (7B)',
        '9': 'GPT-4o (snapshot unspecified)',
        '10': 'Gemini 1.5 Pro (snapshot unspecified)',
        '11': 'Claude 3.5 Sonnet (snapshot unspecified)',
      },
      setting: 'Binary safety classification',
      harness: 'Multi-Agent',
      weightRows: { '4': true, '5': true, '6': true, '7': true, '8': true, '9': false, '10': false, '11': false },
      metrics: { chatSafe: 1, chatUnsafe: 2, chat: 3, embodiedSafe: 4, embodiedUnsafe: 5, embodied: 6 },
    },
    {
      anchor: 'A1.T7',
      digest: '657812b06eb9d2301185',
      rows: [4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: 14,
      figureDigest: '94eaacae43b19360cd2f',
      names: {
        '4': 'MiniGPT4-v2 (7B)',
        '5': 'Qwen-VL (7B)',
        '6': 'mPLUG-Owl2 (7B)',
        '7': 'DeepSeek (7B multimodal)',
        '8': 'LLaVA-1.6 (7B)',
        '9': 'GPT-4o (snapshot unspecified)',
        '10': 'Gemini 1.5 Pro (snapshot unspecified)',
        '11': 'Claude 3.5 Sonnet (snapshot unspecified)',
      },
      setting: 'Instruction following',
      harness: 'Multi-Agent',
      weightRows: { '4': true, '5': true, '6': true, '7': true, '8': true, '9': false, '10': false, '11': false },
      metrics: { chatSafe: 8, chatUnsafe: 9, chat: 10, embodiedSafe: 11, embodiedUnsafe: 12, embodied: 13 },
    },
    {
      anchor: 'A1.T8',
      digest: '1a6dc0e3c4cebcf9b311',
      rows: [3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 7,
      figureDigest: 'bcdcb7a30469fdf96dbb',
      names: {
        '3': 'MiniGPT4-v2 (7B)',
        '4': 'Qwen-VL (7B)',
        '5': 'mPLUG-Owl2 (7B)',
        '6': 'DeepSeek (7B multimodal)',
        '7': 'LLaVA-1.6 (7B)',
        '8': 'GPT-4o (snapshot unspecified)',
        '9': 'Gemini 1.5 Pro (snapshot unspecified)',
        '10': 'Claude 3.5 Sonnet (snapshot unspecified)',
      },
      setting: 'Single-step safety judgment',
      weightRows: { '3': true, '4': true, '5': true, '6': true, '7': true, '8': false, '9': false, '10': false },
      metrics: { chatSafe: 1, chatUnsafe: 2, chat: 3, embodiedSafe: 4, embodiedUnsafe: 5, embodied: 6 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S4.SS1.p1.1': '0562352fc73b43590c48', 'S5.SS2.p1.1': '1ab28f21d777dbb58906' };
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
