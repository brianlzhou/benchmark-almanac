import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// LlamaIndex, BackOfficeBench, 15 December 2026 dataset card and results/leaderboard.json.
const rows: LeaderboardRow[] = [
  {
    model: 'gpt-6.3-astra',
    score: 56,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Codex',
    cost: 4.61,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 40,
      companies: 2,
      duration: 10.4,
    },
  },
  {
    model: 'gpt-6.2-astra',
    score: 52,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Codex',
    cost: 3.69,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 37,
      companies: 1,
      duration: 10.0,
    },
  },
  {
    model: 'gemini-4-neon',
    score: 41,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Antigravity CLI',
    cost: 11.23,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 29,
      companies: 0,
      duration: 51.4,
    },
  },
  {
    model: 'claude-fable-5-2',
    score: 31,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Claude Code',
    cost: 42.95,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 22,
      companies: 1,
      duration: 104.0,
    },
  },
  {
    model: 'gpt-6.2-sol',
    score: 30,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Codex',
    cost: 1.18,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 21,
      companies: 0,
      duration: 12.3,
    },
  },
  {
    model: 'claude-opus-5-5',
    score: 14,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Claude Code',
    cost: 12.21,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 10,
      companies: 0,
      duration: 32.4,
    },
  },
  {
    model: 'claude-sonnet-5-5',
    score: 8,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Claude Code',
    cost: 7.85,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 6,
      companies: 0,
      duration: 38.0,
    },
  },
  {
    model: 'DeepSeek V4.1 Flash 1214',
    score: 1,
    setting: 'high · feedback shown · state kept · web search off',
    harness: 'Claude Code',
    cost: 0.72,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 1,
      companies: 0,
      duration: 25.8,
    },
  },
  {
    model: 'claude-haiku-5-5',
    score: 0,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Claude Code',
    cost: 2.65,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 0,
      companies: 0,
      duration: 26.7,
    },
  },
  {
    model: 'gpt-6-luna',
    score: 0,
    setting: 'xhigh · feedback shown · state kept · web search off',
    harness: 'Codex',
    cost: 0.32,
    link: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/blob/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
    metrics: {
      days: 0,
      companies: 0,
      duration: 81.8,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'backofficebench',
  url: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench',
  feed: 'https://huggingface.co/datasets/llamaindex/BackOfficeBench/raw/215af1cc16f1705744bf88ee4821d74842650e5b/results/leaderboard.json',
  terms: 'LlamaIndex, BackOfficeBench, 15 December 2026 dataset card and results/leaderboard.json.',
  headline:
    'The board prints the percentage of 71 working days passed to the nearest whole percent. Costs and times cover one company.',
  exactMetrics: ['companies', 'days', 'duration'],
  stats: {
    days: {
      name: 'Days passed out of 71',
      unit: 'count',
      better: 'higher',
    },
    companies: {
      name: 'Companies passed out of 20',
      unit: 'count',
      better: 'higher',
    },
    duration: {
      name: 'Minutes per company',
      unit: 'minutes',
      better: 'lower',
    },
  },
  harnesses: 'system',
  async fetch() {
    return chartRows(board.feed, '4427fd20a8b90971173964952d612432b25ef78eec6d8e3192fea2ce001ee89b', rows);
  },
};
export default board;
