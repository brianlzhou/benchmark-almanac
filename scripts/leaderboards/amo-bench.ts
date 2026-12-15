// AMO-Bench's project page publishes dated chart images. Read the printed labels,
// then verify the filename and image bytes every time we check this transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const page = 'https://amo-bench.github.io/';
const image = 'static/images/leaderboard_20260205.png';
const digest = '02a6604360451749229e7b2ca6e4ea6b43e2dc1b32b04b9da864a590e91bac66';

// https://arxiv.org/html/2510.26768v1, Table 1. AVG@32 on the complete test
// and on the parser-gradable subset. Keep the paper's original release date.
const paper: [string, number, number][] = [
  ['GPT-5-Thinking (High)', 52.4, 54.8],
  ['Qwen3-235B-A22B-Thinking-2507', 47.8, 56.2],
  ['DeepSeek-V3.1-Thinking', 47.6, 53.0],
  ['LongCat-Flash-Thinking', 43.6, 45.3],
  ['o4-mini (High)', 40.2, 43.8],
  ['Gemini-2.5-Pro', 38.7, 41.7],
  ['GLM-4.5', 36.8, 41.0],
  ['Qwen3-Next-80B-Thinking', 34.8, 37.4],
  ['DeepSeek-R1-0528', 34.3, 37.1],
  ['o3-mini (High)', 32.3, 34.0],
  ['Qwen3-Max-Instruct', 28.8, 30.9],
  ['Qwen3-Next-80B-Instruct', 18.2, 17.8],
  ['Gemini-2.5-Flash', 18.1, 18.0],
  ['Claude-Sonnet-4.5', 17.6, 18.1],
  ['LongCat-Flash', 14.6, 14.9],
  ['DeepSeek-R1', 10.9, 11.7],
  ['Claude-Opus-4', 10.6, 11.4],
  ['DeepSeek-V3.1', 9.8, 9.6],
  ['Kimi-K2', 7.5, 8.4],
  ['DeepSeek-V3-0324', 5.2, 5.4],
  ['GPT-4.1', 4.1, 4.8],
  ['GPT-4o-20241120', 1.5, 1.9],
];

// 2026-02-05 chart, left to right. Bars encode accuracy, open weights and
// reasoning mode. The other figure gives no exact output-token labels.
const chart: [string, number, boolean, boolean][] = [
  ['Qwen3-Max-Thinking', 65.1, false, true],
  ['Gemini-3-Pro', 63.1, false, true],
  ['GLM-4.7', 62.4, true, true],
  ['Kimi-K2.5', 61.8, true, true],
  ['DeepSeek-V3.2-Speciale', 60.3, true, true],
  ['Doubao-Seed-1.8', 60.0, false, true],
  ['GPT-5.1-Thinking', 56.4, false, true],
  ['Kimi-K2-Thinking', 56.0, true, true],
  ['Claude-Opus-4.5', 54.8, false, true],
  ['LongCat-Flash-Thinking-2601', 54.6, true, true],
  ['GLM-4.6', 54.1, true, true],
  ['GPT-5-Thinking', 52.4, false, true],
  ['DeepSeek-V3.2-Thinking', 51.9, true, true],
  ['Grok-4', 48.6, false, true],
  ['Qwen3-235B-A22B-Thinking-2507', 47.8, true, true],
  ['DeepSeek-V3.1-Thinking', 47.6, true, true],
  ['Grok-4.1-Fast', 47.3, false, true],
  ['LongCat-Flash-Thinking', 43.6, true, true],
  ['o4-mini', 40.2, false, true],
  ['Gemini-2.5-Pro', 38.7, false, true],
  ['Qwen3-Next-80B-Thinking', 34.8, true, true],
  ['o3-mini', 32.4, false, true],
  ['Qwen3-Max-Instruct', 28.8, false, false],
  ['Claude-Sonnet-4.5', 27.7, false, true],
  ['Qwen3-Next-80B-Instruct', 18.2, true, false],
  ['Gemini-2.5-Flash', 18.1, false, true],
  ['LongCat-Flash', 14.6, true, false],
  ['DeepSeek-V3.1', 9.8, true, false],
  ['Kimi-K2', 7.5, true, false],
  ['DeepSeek-V3-0324', 5.2, true, false],
  ['GPT-4.1', 4.1, false, false],
  ['GPT-4o-20241120', 1.5, false, false],
];

const board: Leaderboard = {
  benchmark: 'amo-bench', static: 'paper', url: page, feed: page + image,
  terms: 'The authors publish their results on the AMO-Bench project page and in the MIT-licensed repository.',
  headline: 'AMO-Bench accuracy from the February 2026 chart and Table 1. The paper also reports AVG@32 on the parser-gradable subset.',
  parts: {
    amoBenchP: { name: 'AMO-Bench-P', note: 'Parser-gradable subset of AMO-Bench.' },
  },
  aliases: {
    // Alibaba names qwen3-max-2026-01-23 in https://www.alibabacloud.com/blog/pushing-qwen3-max-thinking-beyond-its-limits_602834
    'Qwen3-Max-Thinking': 'qwen3-max-jan-2026',
    'GPT-5.1-Thinking': 'gpt-5-1',
    'DeepSeek-V3.2-Thinking': 'deepseek-v3-2',
    'GPT-5-Thinking (High)': 'gpt-5',
    // the paper lists DeepSeek-R1-0528 separately, so plain DeepSeek-R1 is the January release
    'DeepSeek-R1': 'deepseek-r1',
    'GPT-4o-20241120': 'gpt-4o-nov-2024',
    'LongCat-Flash': 'longcat-flash-chat',
    'Qwen3-Next-80B-Instruct': 'qwen3-next-80b-a3b-instruct',
    'Qwen3-Max-Instruct': 'qwen3-max',
    // the registry's qwen3-next-80b-a3b card is Qwen3-Next-80B-A3B-Thinking
    'Qwen3-Next-80B-Thinking': 'qwen3-next-80b-a3b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(page)).replace(/<!--[\s\S]*?-->/g, '');
    const current = [...html.matchAll(/<img\b[^>]*\bsrc=["']([^"']*leaderboard[^"']*)["']/gi)];
    if (current.length !== 1 || current[0][1] !== image) throw new Error('AMO-Bench: check for an updated leaderboard');
    const rows: LeaderboardRow[] = paper.map(([model, score, amoBenchP]) => {
      const effort = model.match(/\s*\((High|Medium|Low)\)$/)?.[1].toLowerCase();
      const setting = effort ?? (model === 'DeepSeek-V3.1-Thinking' ? 'thinking' : model === 'DeepSeek-V3.1' ? 'non-thinking' : undefined);
      return { model, score, setting, trials: 32, date: '2025-10-31', metrics: { amoBenchP } };
    });
    for (const [model, score, open, reasoning] of chart) {
      const original = rows.find(r => r.model.replace(/ \(High\)$/, '') === model && r.score === score);
      if (original) original.open = open;
      // o3-mini and Claude Sonnet 4.5 have different scores in the figure.
      // The new values have no accompanying parser-subset or effort results.
      else rows.push({ model, score, open, setting: 'February 2026 chart, ' + (reasoning ? 'reasoning' : 'non-reasoning') });
    }
    if (rows.length !== 38 || rows.filter(r => r.open !== undefined).length !== 32) throw new Error('AMO-Bench: inconsistent chart overlap');
    return checkedImageRows(page + image, digest, rows);
  },
};
export default board;
