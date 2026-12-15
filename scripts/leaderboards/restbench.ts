import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 7, Table 4, TMDB and Spotify CP%. Table 2 and §4.3, pp. 6–7. §§5.1–5.2, pp. 7–8.
const rows: PaperComponents[] = [
  {
    model: 'text-davinci-003',
    harness: 'Offline',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 29.0,
      tmdb: 33.0,
      tmdbDelta: 1.52,
      spotifySuccess: 14.5,
      spotify: 36.4,
      spotifyDelta: 1.1,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'text-davinci-003',
    harness: 'DEPS',
    setting: 'RestBench test · temperature 0 · up to 10 steps',
    metrics: {
      tmdbSuccess: 38.0,
      tmdb: 43.0,
      tmdbDelta: 1.2,
      spotifySuccess: 19.3,
      spotify: 43.8,
      spotifyDelta: 1.74,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'text-davinci-003',
    harness: 'ReAct with RestGPT executor',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 44.0,
      tmdb: 57.0,
      tmdbDelta: 0.76,
      spotifySuccess: 54.5,
      spotify: 49.1,
      spotifyDelta: 0.31,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'text-davinci-003',
    harness: 'Reflexion',
    setting: 'RestBench test · temperature 0 · up to 2 trials',
    metrics: {
      tmdbSuccess: 52.0,
      tmdb: 59.0,
      tmdbDelta: 1.37,
      spotifySuccess: 59.6,
      spotify: 61.4,
      spotifyDelta: 1.68,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'text-davinci-003',
    harness: 'RestGPT',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 75.0,
      tmdb: 79.0,
      tmdbDelta: 0.55,
      spotifySuccess: 72.7,
      spotify: 74.5,
      spotifyDelta: 0.25,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'text-davinci-003',
    harness: 'RestGPT w/o Parser',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 46.0,
      tmdb: 53.0,
      tmdbDelta: 0.6,
      spotifySuccess: 47.3,
      spotify: 52.7,
      spotifyDelta: 0.24,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'gpt-3.5-turbo-0301',
    harness: 'RestGPT',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 68.0,
      tmdb: 65.0,
      tmdbDelta: 0.72,
      spotifySuccess: 69.1,
      spotify: 72.3,
      spotifyDelta: 0.28,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'Llama-2-13b-chat-hf',
    harness: 'RestGPT',
    setting: 'RestBench test · temperature 0',
    metrics: { tmdbSuccess: 0.0, tmdb: 0.0, spotifySuccess: 0.0, spotify: 0.0 },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
  {
    model: 'vicuna-13b-v1.5',
    harness: 'RestGPT',
    setting: 'RestBench test · temperature 0',
    metrics: {
      tmdbSuccess: 9.0,
      tmdb: 15.0,
      tmdbDelta: 1.21,
      spotifySuccess: 12.7,
      spotify: 20.6,
      spotifyDelta: 1.52,
    },
    link: 'https://arxiv.org/pdf/2306.06624#page=7',
  },
];

const board: Leaderboard = {
  benchmark: 'restbench',
  url: 'https://arxiv.org/abs/2306.06624',
  feed: 'https://arxiv.org/pdf/2306.06624',
  terms: 'Results from arXiv:2306.06624.',
  static: 'paper',
  headline:
    'We average the published correct-path percentages for TMDB and Spotify equally for each system on the RestBench test set.',
  harnesses: 'system',
  aliases: { 'Llama-2-13b-chat-hf': 'llama-2-chat-13b' },
  parts: {
    tmdb: { name: 'TMDB correct path', unit: '%', better: 'higher' },
    spotify: { name: 'Spotify correct path', unit: '%', better: 'higher' },
  },
  stats: {
    tmdbSuccess: {
      name: 'TMDB success',
      unit: '%',
      better: 'higher',
      note: 'The authors assessed successful completion manually.',
    },
    tmdbDelta: { name: 'TMDB extra calls on successful instructions', unit: 'count', better: 'lower' },
    spotifySuccess: {
      name: 'Spotify success',
      unit: '%',
      better: 'higher',
      note: 'The authors assessed successful completion manually.',
    },
    spotifyDelta: { name: 'Spotify extra calls on successful instructions', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '61e65633db1e073de1690a14f87a5c8104e4540012794b92f9d5eeb0d61a1b34',
      completePaperScores(rows, { kind: 'mean', keys: ['tmdb', 'spotify'] }),
    );
  },
};
export default board;
