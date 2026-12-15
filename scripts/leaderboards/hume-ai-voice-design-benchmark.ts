// Hume AI Text-to-Speech Voice Design Leaderboard: table on page 2 of Google DeepMind's Gemini 3.8 TTS evaluation methodology PDF.
// Values verified in two visual passes on 2026-12-10 and guarded by the PDF SHA-256.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PDF = 'https://deepmind.google/models/evals-methodology/gemini-3-8-tts';
const SHA256 = 'd2e81dd12aedaae8a23dffff5dc7083a7504fadec98c2a2a872786def68694b1';

const board: Leaderboard = {
  benchmark: 'hume-ai-voice-design-benchmark',
  static: 'paper',
  url: PDF,
  feed: `${PDF} (page 2 Hume AI Text-to-Speech Voice Design Leaderboard, transcribed 2026-12-10)`,
  terms: 'Public Google DeepMind evaluation methodology PDF reporting Hume AI benchmark results. Benchmark Almanac credits Hume AI and Google DeepMind and links the source.',
  stats: {
    multilingual: { name: 'Multilingual', unit: 'score', better: 'higher' },
    accents: { name: 'Accents', unit: 'score', better: 'higher' },
    voiceQualities: { name: 'Voice Qualities', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    return chartRows(PDF, SHA256, [
      { model: 'Gemini 3.8 Flash TTS', score: 71.4, metrics: { multilingual: 3.82, accents: 60.8, voiceQualities: 74.6 } },
      { model: 'ElevenLabs Voice Design v3', score: 70.8, metrics: { multilingual: 3.65, accents: 45.4, voiceQualities: 76.6 } },
      { model: 'Inworld Voice Design', score: 69.8, metrics: { multilingual: 3.57, accents: 35.8, voiceQualities: 76.3 } },
    ]);
  },
};

export default board;
