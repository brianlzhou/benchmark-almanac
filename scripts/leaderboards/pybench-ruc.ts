// Table 3 from the authors' GitHub page. Keep the printed Overall column.
// Several entries, including Llama3-Instruct 70B, do not agree with the five
// task scores. The last two columns are separate benchmarks, HumanEval and MBPP.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://raw.githubusercontent.com/Mercury7353/PyBench/HEAD/images/leaderboard.png';
const sha = '084d7fc0ae7f65e632a1998392ef156cc051d0e251b2ebb40077c2e91c187d55';
function row(name: string, params: number | undefined, llm: number, chart: number, text: number,
             image: number, math: number, software: number, score: number, turns: number): LeaderboardRow {
  return {
    model: guardW4Snapshot(name), params, open: params === undefined ? false : undefined, score,
    metrics: { llm, chart, text, image, math, software, turns },
  };
}
const rows = [
  row('GPT-3.5 Turbo', undefined, 58.3, 72.6, 60.9, 70.8, 100, 0, 62.9, 5.2),
  row('GPT-4o', undefined, 81.8, 80.6, 82.6, 77.1, 100, 100, 79.7, 4.3),
  row('GPT-4o-mini', undefined, 67.1, 77.4, 69.6, 87.5, 100, 100, 81.1, 4.5),
  row('Llama3-70B-Instruct', 70, 80.2, 38.7, 34.8, 72.9, 33.3, 50, 78.3, 4),
  row('CodeLlama-70B-Instruct', 70, 26.6, 24.2, 17.4, 41.7, 16.7, 0, 37.8, 7.5),
  row('Deepseek-llm-67B-chat', 67, 39.4, 21, 17.4, 37.5, 33.3, 25, 26.6, 9.2),
  row('Deepseek-coder-33B-Instruct', 33, 35.3, 22.6, 0, 4.2, 16.7, 0, 37, 6.7),
  row('CodeLlama-34B-Instruct', 34, 9.6, 8.1, 13, 0, 16.7, 0, 6.3, 8.9),
  row('Yi-1.5-34B-Chat-16K', 34, 44.2, 33.9, 34.8, 56.3, 50, 0, 41.3, 9),
  row('Qwen-1.5-32B-Chat', 32, 43, 12.9, 39.1, 10.4, 50, 75, 19.6, 9.3),
  row('Gemma-2-27B-Instruct', 27, 66.1, 58.1, 56.5, 87.5, 83.3, 75, 69.2, 5),
  row('Llama3-8B-Instruct', 8, 49.7, 43.5, 26.1, 72.9, 66.7, 50, 49.7, 6.7),
  row('Mistral-7B-Instruct-v0.2', 7, 17.5, 17.7, 17.4, 18.8, 16.7, 0, 17.5, 8.9),
  row('Gemma-2-9B-Instruct', 9, 41.7, 37.1, 30.4, 70.1, 83.3, 50, 49.7, 7.2),
  row('Qwen2-7B-Instruct', 7, 57.8, 59.7, 47.8, 58.3, 83.3, 75, 58.7, 5.9),
  row('CodeQwen1.5-7B-chat', 7, 49.2, 48.4, 43.5, 66.7, 83.3, 25, 54.5, 7.9),
  row('CodeActAgent-Llama2-7B', 7, 12.4, 16.1, 21.7, 20.8, 33.3, 0, 18.9, 8.1),
  row('CodeActAgent-Mistral-7B-v0.1', 7, 18.8, 17.7, 4.3, 20.8, 16.7, 0, 16.1, 8.8),
  row('OpenCodeInterpreter-DS-6.7B', 6.7, 25, 11.3, 21.7, 75, 66.7, 25, 51.7, 6.8),
  row('InternLM2_5-chat-7B', 7, 17.5, 32.3, 13, 4.17, 50, 25, 20.27, 9.84),
  row('PyLlama3-8B (w/o cpt)', 8, 56.7, 58, 52.2, 73, 50, 50, 58.7, 6.3),
  row('PyLlama3-8B', 8, 73.4, 62.9, 65.2, 56.3, 66.7, 50, 60.8, 6.1),
];
const board: Leaderboard = {
  benchmark: 'pybench-ruc', static: 'paper', feed, url: 'https://github.com/Mercury7353/PyBench#-leaderboard',
  terms: 'The authors publish Table 3 as a public image in their PyBench repository. The image has no separate score license.',
  headline: 'Overall unit-test pass rate in Table 3. The authors report 78.3% for Llama3-70B-Instruct, higher than any of its five task scores.',
  parts: { chart: 'Chart analysis', text: 'Text analysis', image: 'Image and audio editing', math: 'Math', software: 'Software' },
  stats: {
    llm: { name: 'LLM-judged pass rate', unit: '%', better: 'higher' },
    turns: { name: 'Average turns', unit: 'count', better: 'lower' },
  },
  fetch: () => checkedImageRows(feed, sha, rows),
};
export default board;
