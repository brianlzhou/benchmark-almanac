// The versioned dataset card contains 47 direct-answer results and four
// subjects per run. The seven-row paper comparison uses different prompts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://huggingface.co/datasets/ikala/tmmluplus/raw/v1.0/README.md';
const subjects = ['STEM', 'Social Science', 'Humanities', 'Other'];
const unlisted = new Map([
  ['Reka Edge', 'Reka Edge [TMMLU+ v1.0 release]'],
  ['Qwen/Qwen-14B', 'Qwen/Qwen-14B [base checkpoint]'],
  ['CausalLM/7B', 'CausalLM/7B [CausalLM checkpoint]'],
  ...['Gemini-1.5-flash', 'Gemini-1.5-pro', 'Qwen-max'].map((label): [string, string] =>
    [label, label + ' (snapshot unspecified)']),
]);

export function tmmluRows(source: string): LeaderboardRow[] {
  const header = ['model', ...subjects, 'Average'].join('|');
  const groups = markdownTables(source).filter(t => t[0]?.join('|') === header);
  if (!source.includes('0-shot direct answering') || groups.length !== 1 || groups[0].length < 48)
    throw new Error('TMMLU+ v1.0 results missing');
  const seen = new Set<string>();
  return groups[0].slice(1).map(([label, ...values]) => {
    if (!label || seen.has(label) || values.length !== 5 ||
      values.some(v => !/^\d+(?:\.\d+)?$/.test(v) || Number(v) > 100)) throw new Error('Invalid TMMLU+ result');
    seen.add(label);
    return { model: unlisted.get(label) ?? label, setting: 'v1.0, zero-shot direct answering',
      score: Number(values[4]), metrics: Object.fromEntries(subjects.map((k, i) => [k, Number(values[i])])) };
  });
}

const board: Leaderboard = {
  benchmark: 'tmmlu-plus',
  static: 'paper',
  url: 'https://huggingface.co/datasets/ikala/tmmluplus/blob/v1.0/README.md', feed,
  terms: 'The v1.0 dataset card specifies the MIT license. https://huggingface.co/datasets/ikala/tmmluplus/blob/v1.0/README.md',
  headline: 'The dataset card reports average accuracy on TMMLU+ v1.0 with zero-shot direct answers.',
  parts: Object.fromEntries(subjects.map(name => [name, { name }])),
  aliases: {
    'gpt-5-2025-08-07': 'gpt-5', 'gpt-oss:120b': 'gpt-oss-120b', 'gpt-oss:20b': 'gpt-oss-20b',
    'gpt-4-0613': 'gpt-4-jun-2023', 'gpt-3.5-turbo-0613': 'gpt-3-5-turbo-jun-2023',
    'Gemini-pro': 'gemini-1-0-pro', 'Qwen/Qwen-14B-Chat': 'qwen-14b', 'Qwen/Qwen-7B': 'qwen-7b',
    'Qwen/Qwen1.5-14B-Chat': 'qwen1-5-14b-chat', 'Qwen/Qwen-1_8B': 'qwen-1-8b',
    '01-ai/Yi-34B-Chat': 'yi-34b-chat', '01-ai/Yi-6B-Chat': 'yi-6b-chat',
    'baichuan-inc/Baichuan2-13B-Chat': 'baichuan2-13b-chat', 'THUDM/chatglm3-6b': 'chatglm3-6b',
    'deepseek-ai/deepseek-llm-67b-chat': 'deepseek-llm-67b',
  },
  async fetch() { return tmmluRows(await fetchText(feed)); },
};
export default board;
