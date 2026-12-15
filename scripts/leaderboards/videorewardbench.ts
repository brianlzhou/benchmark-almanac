import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'videorewardbench',
  paper: '2509.00484',
  terms:
    'Results from Tables 4 and 7 and Sections 5.1 and 5.2 of arXiv:2509.00484. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 gives overall accuracy on 1,563 video preference triplets and macro accuracy over five categories. Table 7 identifies model versions and settings. Sections 5.1 and 5.2 add three exact scores for score merging and the frame sweep.',
  aliases: {
    'Gemini-2.5-flash (2025-06)': 'gemini-2-5-flash-jun-2025',
    'Gemini-2.5-Pro (2025-06)': 'gemini-2-5-pro-jun-2025',
  },
  parts: {
    longPerception: {
      name: 'Long perception',
      unit: '%',
      better: 'higher',
      note: 'This category contains 283 video preference triplets.',
    },
    shortPerception: {
      name: 'Short perception',
      unit: '%',
      better: 'higher',
      note: 'This category contains 413 video preference triplets.',
    },
    knowledge: {
      name: 'Knowledge',
      unit: '%',
      better: 'higher',
      note: 'This category contains 238 video preference triplets.',
    },
    reasoning: {
      name: 'Reasoning',
      unit: '%',
      better: 'higher',
      note: 'This category contains 278 video preference triplets.',
    },
    safety: { name: 'Safety', unit: '%', better: 'higher', note: 'This category contains 351 video preference triplets.' },
  },
  stats: { macro: { name: 'Macro accuracy', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '3a983b02877a2e94fc71',
      rows: [5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 30, 31, 32, 34, 35, 37],
      model: 0,
      score: 7,
      figureDigest: '5088cffe2517e54a885c',
      names: {
        '5': 'gpt-4o-mini-2024-07-18',
        '6': 'gpt-4o-2024-11-20',
        '7': 'claude-3-7-sonnet-20250219',
        '8': 'Gemini-2.5-flash (2025-06)',
        '9': 'Gemini-2.5-Pro (2025-06)',
        '11': 'Aria',
        '12': 'MiniCPM-o-2_6',
        '13': 'mPLUG-Owl3-7B-241101',
        '14': 'Phi-3.5-vision-instruct',
        '15': 'InternVideo2_5_Chat_8B',
        '16': 'InternVL3-8B',
        '17': 'InternVL3-78B',
        '18': 'llava-onevision-qwen2-7b-ov-chat',
        '19': 'llava-onevision-qwen2-72b-ov-chat',
        '20': 'LLaVA-Video-7B-Qwen2',
        '21': 'LLaVA-Video-72B-Qwen2',
        '22': 'Qwen2-VL-72B-Instruct',
        '23': 'Qwen2.5-VL-7B-Instruct',
        '24': 'Qwen2.5-VL-72B-Instruct',
        '26': 'llava-critic-7b',
        '27': 'llava-critic-72b',
        '28': 'UnifiedReward-7b',
        '30': 'UnifiedReward-Think-7b',
        '31': 'R1-Reward',
        '32': 'Flex-Judge (Flex-VL-7B)',
        '34': 'IXC-2.5-Reward (internlm-xcomposer2d5-7b-reward)',
        '35': 'Skywork-VL Reward (Skywork-VL-Reward-7B)',
        '37': 'MM-RLHF-Reward (MM-RLHF-Reward-7B-llava-ov-qwen)',
      },
      settings: {
        '5': 'API, 32 frames, T=0, max 2048',
        '6': 'API, 50 frames, T=0, max 2048',
        '7': 'API, 20 frames, T=0, max 2048',
        '8': 'API, 1 fps, T=0, max 2048',
        '9': 'API, 1 fps, T=0, max 2048',
        '11': 'HF, 8 frames, T=0, max 2048',
        '12': 'HF, 32 frames, T=0, max 2048',
        '13': 'HF, 64 frames, T=0, max 2048',
        '14': 'HF, 8 frames, T=0, max 2048',
        '15': 'HF, 128 frames, T=0, max 2048',
        '16': 'HF, 32 frames, T=0, max 2048',
        '17': 'HF, 8 frames, T=0, max 2048',
        '18': 'HF, 32 frames, T=0, max 2048',
        '19': 'HF, 32 frames, T=0, max 2048',
        '20': 'HF, 64 frames, T=0, max 2048',
        '21': 'HF, 64 frames, T=0, max 2048',
        '22': 'HF, 64 frames, T=0, max 2048',
        '23': 'HF, 64 frames, T=0, max 2048',
        '24': 'HF, 64 frames, T=0, max 2048',
        '26': 'HF, 32 frames, T=0, max 4096',
        '27': 'HF, 32 frames, T=0, max 4096',
        '28': 'HF, 32 frames, T=0, max 4096',
        '30': 'HF, 32 frames, T=0, max 4096',
        '31': 'HF, 64 frames, T=1e-06, max 4096',
        '32': 'HF, 64 frames, T=0, max 4096',
        '34': 'HF, 16 frames',
        '35': 'HF, 64 frames',
        '37': 'HF, 32 frames, T=0, max 4096',
      },
      weightRows: {
        '5': false,
        '6': false,
        '7': false,
        '8': false,
        '9': false,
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
        '23': true,
        '24': true,
      },
      parameterCounts: {
        '11': 25.0,
        '12': 8.0,
        '13': 7.0,
        '14': 4.2,
        '15': 8.0,
        '16': 8.0,
        '17': 78.0,
        '18': 7.0,
        '19': 72.0,
        '20': 7.0,
        '21': 72.0,
        '22': 72.0,
        '23': 7.0,
        '24': 72.0,
        '26': 7.0,
        '27': 72.0,
        '28': 7.0,
        '30': 7.0,
        '31': 7.0,
        '32': 7.0,
        '34': 7.0,
        '35': 7.0,
        '37': 7.0,
      },
      metrics: { longPerception: 2, shortPerception: 3, knowledge: 4, reasoning: 5, safety: 6, macro: 8 },
    },
  ],
};
const paper = publishedArxiv(config);
// Table 7 supplies version labels and generation settings for Table 4.
// Section 5.1 gives two exact scores for score merging. In Section 5.2,
// the one-frame result is clear. The prose and Figure 5 disagree on the last frame count.
const pins = {
  'A1.T7': '82db790ffc562756d803f9ac0670edafcd7f5df01b1faa346ae0f9d548da1404',
  'S5.SS1.p1.1': 'b1a86a5f19dffc0a2cdd9553be4a7f6eb0318142def32a5688d78c46fefeb8d6',
  'S5.SS1.p2.1': 'a0f3bc14407fcbae78c1311966f4b9d89108193f6b05157769eee6eab19a8b59',
  'S5.SS2.p1.1': '916f0cf9ee057c577805922dcbfa21dc7967c83733cd42aa981b8357a6ecb6ff',
};
const experiments = [
  {
    model: 'MM-RLHF-Reward (MM-RLHF-Reward-7B-llava-ov-qwen)',
    params: 7.0,
    setting: 'Score merging, T=1.0, K=1',
    score: 54.5,
  },
  {
    model: 'MM-RLHF-Reward (MM-RLHF-Reward-7B-llava-ov-qwen)',
    params: 7.0,
    setting: 'Score merging, T=1.0, K=7',
    score: 56.5,
  },
  { model: 'llava-critic-72b', params: 72.0, setting: 'Frame sweep, 1 frame, T=0', score: 52.0 },
];
export default {
  ...paper,
  async fetch() {
    const html = await paperHtml('https://arxiv.org/html/' + config.paper);
    const parts = Array.from(html.matchAll(/<(figure|p)\b[^>]*>[\s\S]*?<\/\1>/gi), (m) => m[0]);
    for (const [id, hash] of Object.entries(pins)) {
      const matches = parts.filter((tag) => tag.slice(0, tag.indexOf('>')).includes('id="' + id + '"'));
      if (matches.length !== 1 || createHash('sha256').update(matches[0]).digest('hex') !== hash)
        throw new Error('VideoRewardBench source changed or absent: ' + id);
    }
    const rows = publishedRows(html, config.blocks);
    return rows.concat(experiments.map((r) => ({ ...r })));
  },
};
