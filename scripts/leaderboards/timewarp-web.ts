import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const feed = 'https://timewarp-web.github.io/static/images/MainTable.png';
const digest = 'daf4c2499af4f2ae26390192d9c9d3566d8bfe40451c9dc81f2c306fb9e5d3c9';

// Two passes, by row and then by column. O/A is the authors' printed success rate.
// Wiki, News, Shop, Multi and the six UI versions are separate breakdowns of the same runs.
function result(
  model: string, setting: string, score: number,
  [wiki, news, shop, multi]: [number, number, number, number],
  [v1, v2, v3, v4, v5, v6]: [number, number, number, number, number, number],
): LeaderboardRow {
  return { model, setting, score, metrics: { wiki, news, shop, multi, v1, v2, v3, v4, v5, v6 } };
}

const rows: LeaderboardRow[] = [
  // Qwen-3VL 8B
  result('Qwen-3VL 8B (variant unspecified)', 'HTML', 24.3,
    [20.8, 33.6, 20.8, 24.4], [27.8, 23.3, 22.6, 24.6, 20.4, 27.2]),
  result('Qwen-3VL 8B (variant unspecified)', 'Accessibility tree (AXT)', 23.0,
    [19.0, 32.8, 18.1, 24.9], [20.7, 22.0, 24.6, 27.5, 19.4, 23.9]),
  result('Qwen-3VL 8B (variant unspecified)', 'UI screenshot (SS)', 0.6,
    [0.7, 1.8, 0.2, 0.0], [1.3, 0.6, 0.6, 0.6, 0.3, 0.3]),
  result('Qwen-3VL 8B (variant unspecified)', 'Set of marks (SoM)', 11.9,
    [6.8, 16.4, 15.2, 10.6], [2.6, 4.5, 7.8, 21.4, 14.2, 21.0]),
  // Qwen-3VL 8B Thinking
  result('Qwen-3VL 8B Thinking', 'HTML', 12.6,
    [8.8, 26.5, 9.3, 8.4], [12.6, 12.6, 10.4, 12.9, 12.0, 15.2]),
  result('Qwen-3VL 8B Thinking', 'Accessibility tree (AXT)', 12.8,
    [11.1, 26.9, 8.6, 6.7], [14.4, 9.4, 11.0, 13.6, 12.3, 16.5]),
  result('Qwen-3VL 8B Thinking', 'UI screenshot (SS)', 0.8,
    [0.0, 1.8, 1.4, 0.0], [1.3, 0.3, 1.0, 1.0, 0.0, 1.0]),
  result('Qwen-3VL 8B Thinking', 'Set of marks (SoM)', 4.8,
    [1.4, 8.1, 9.1, 1.2], [1.9, 1.3, 3.5, 6.5, 3.2, 12.3]),
  // Gemma-3 12B
  result('Gemma-3 12B', 'HTML', 15.3,
    [14.0, 27.8, 10.5, 10.6], [13.3, 12.6, 14.6, 18.4, 12.9, 19.7]),
  result('Gemma-3 12B', 'Accessibility tree (AXT)', 18.3,
    [15.4, 27.8, 13.2, 19.1], [19.7, 15.2, 19.1, 18.8, 15.8, 21.7]),
  result('Gemma-3 12B', 'UI screenshot (SS)', 8.8,
    [7.1, 15.2, 8.6, 5.3], [8.7, 8.1, 8.4, 8.7, 10.7, 8.1]),
  result('Gemma-3 12B', 'Set of marks (SoM)', 11.0,
    [9.9, 15.4, 11.7, 7.2], [7.4, 9.1, 10.3, 14.8, 9.7, 14.5]),
  // Qwen-3 4B
  result('Qwen-3 4B (snapshot unspecified)', 'HTML', 20.5,
    [19.0, 26.0, 18.5, 19.8], [21.7, 19.8, 21.1, 21.0, 17.1, 22.6]),
  result('Qwen-3 4B (snapshot unspecified)', 'Accessibility tree (AXT)', 20.4,
    [20.3, 25.3, 18.1, 18.6], [22.0, 18.4, 19.4, 20.7, 18.8, 23.0]),
  // Training changes model weights. Keep these fine-tunes distinct from each starting model.
  result('Qwen-3 4B (BC v6 fine-tune)', 'AXT, behavior cloning on v6', 19.5,
    [11.5, 38.9, 20.2, 11.1], [17.5, 19.4, 21.3, 23.0, 17.8, 18.1]),
  result('Qwen-3 4B (BC v1–6 fine-tune)', 'AXT, behavior cloning on v1–6', 18.5,
    [10.2, 34.9, 16.5, 16.6], [16.8, 17.1, 17.5, 21.4, 22.0, 16.5]),
  result('Qwen-3 4B (TimeWarp-BC fine-tune)', 'AXT, TimeWarp-BC', 37.7,
    [31.0, 43.2, 30.7, 49.8], [39.8, 35.6, 40.8, 36.6, 34.9, 38.5]),
  // Qwen-3 4B Thinking
  result('Qwen-3 4B Thinking (snapshot unspecified)', 'HTML', 29.2,
    [27.2, 33.1, 28.4, 29.2], [28.8, 28.8, 29.5, 32.0, 26.2, 30.1]),
  result('Qwen-3 4B Thinking (snapshot unspecified)', 'Accessibility tree (AXT)', 28.8,
    [26.9, 31.1, 28.8, 29.0], [29.1, 28.5, 28.8, 31.7, 24.9, 29.5]),
  result('Qwen-3 4B Thinking (BC v6 fine-tune)', 'AXT, behavior cloning on v6', 8.6,
    [4.1, 17.4, 9.7, 5.1], [6.5, 5.2, 9.0, 10.7, 9.4, 11.0]),
  result('Qwen-3 4B Thinking (BC v1–6 fine-tune)', 'AXT, behavior cloning on v1–6', 12.6,
    [4.3, 31.1, 16.0, 1.9], [15.2, 12.9, 10.7, 13.6, 12.0, 11.0]),
  result('Qwen-3 4B Thinking (TimeWarp-BC fine-tune)', 'AXT, TimeWarp-BC', 27.4,
    [16.1, 37.6, 23.3, 37.5], [27.8, 28.2, 28.2, 26.2, 26.9, 26.9]),
  // Llama-3.1 8B
  result('Llama-3.1 8B', 'HTML', 0.0,
    [0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]),
  result('Llama-3.1 8B', 'Accessibility tree (AXT)', 0.7,
    [2.3, 0.0, 0.0, 0.0], [0.4, 0.8, 0.4, 1.0, 0.8, 0.8]),
  result('Llama-3.1 8B (BC v6 fine-tune)', 'AXT, behavior cloning on v6', 3.3,
    [0.5, 9.9, 3.7, 0.2], [2.6, 4.5, 2.3, 3.9, 0.0, 6.5]),
  result('Llama-3.1 8B (BC v1–6 fine-tune)', 'AXT, behavior cloning on v1–6', 0.3,
    [0.0, 1.3, 0.0, 0.0], [0.0, 1.0, 0.3, 0.0, 0.0, 0.3]),
  result('Llama-3.1 8B (TimeWarp-BC fine-tune)', 'AXT, TimeWarp-BC', 27.0,
    [12.7, 42.9, 24.3, 34.0], [28.8, 28.8, 27.2, 27.5, 22.0, 27.5]),
];

const board: Leaderboard = {
  benchmark: 'timewarp-web',
  static: 'paper',
  url: 'https://timewarp-web.github.io/#findings-section',
  feed,
  terms: 'Md Farhan Ishmam and Kenneth Marino, TimeWarp, NeurIPS 2026. The authors publish the main results table on their project page.',
  headline: 'The authors report overall task success across six interface versions, including tasks that span more than one environment.',
  parts: {
    wiki: { name: 'Wiki', group: 'Environment' },
    news: { name: 'News', group: 'Environment' },
    shop: { name: 'Shop', group: 'Environment' },
    multi: { name: 'Multi-environment', group: 'Environment' },
    v1: { name: 'v1', group: 'UI version' },
    v2: { name: 'v2', group: 'UI version' },
    v3: { name: 'v3', group: 'UI version' },
    v4: { name: 'v4', group: 'UI version' },
    v5: { name: 'v5', group: 'UI version' },
    v6: { name: 'v6', group: 'UI version' },
  },
  fetch: () => chartRows(feed, digest, rows),
};
export default board;
