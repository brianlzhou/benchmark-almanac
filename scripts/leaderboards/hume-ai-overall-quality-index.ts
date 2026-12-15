// Hume AI Text-to-Speech Quality Benchmark (Overall Quality Index): table on page 2 of Google DeepMind's Gemini 3.8 TTS evaluation methodology PDF.
// Values verified in two visual passes on 2026-12-10 and guarded by the PDF SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PDF = 'https://deepmind.google/models/evals-methodology/gemini-3-8-tts';
const SHA256 = 'd2e81dd12aedaae8a23dffff5dc7083a7504fadec98c2a2a872786def68694b1';

const board: Leaderboard = {
  benchmark: 'hume-ai-overall-quality-index',
  static: 'paper',
  url: PDF,
  feed: `${PDF} (page 2 Hume AI Text-to-Speech Quality Benchmark, transcribed 2026-12-10)`,
  terms: 'Public Google DeepMind evaluation methodology PDF reporting Hume AI benchmark results. Benchmark Almanac credits Hume AI and Google DeepMind and links the source.',
  stats: {
    humanLikeVariation: { name: 'Human-like variation', unit: 'score', better: 'higher' },
    multispeaker: { name: 'Multispeaker', unit: 'score', better: 'higher' },
    styleTagControl: { name: 'Style Tag Control', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(PDF, SHA256, [
      { model: 'Gemini 3.8 Flash TTS', score: 0.92, metrics: { humanLikeVariation: 4.58, multispeaker: 4.14, styleTagControl: 4.34 } },
      { model: 'Gemini 3.8 Flash-Lite TTS', score: 0.914, metrics: { humanLikeVariation: 4.51, multispeaker: 4.1, styleTagControl: 4.32 } },
      { model: 'Gemini 3.1 Flash TTS', score: 0.783, metrics: { humanLikeVariation: 3.95, multispeaker: 3.6, styleTagControl: 4.31 } },
      { model: 'Eleven Labs v3', score: 0.706, metrics: { humanLikeVariation: 5.0, multispeaker: 3.85, styleTagControl: 3.89 } },
      { model: 'Eleven Labs v3', setting: 'conversational', score: 0.769, metrics: { humanLikeVariation: 4.97, styleTagControl: 3.97 } },
      { model: 'Cartesia Sonic 3.6', score: 0.84, metrics: { humanLikeVariation: 3.4, styleTagControl: 3.37 } },
      { model: 'gpt-4o-mini-tts', score: 0.74, metrics: { humanLikeVariation: 4.22 } },
      { model: 'Inworld TTS-2', score: 0.576, metrics: { humanLikeVariation: 3.76, styleTagControl: 4.15 } },
    ]);
  },
};

export default board;
