import type { Leaderboard } from './types.ts';
import { datasetResults, speechSource } from '../lib/boards/speech-anti-spoofing.ts';

export default {
  benchmark: 'lrlspoof',
  ...speechSource,
  host: 'Speech Anti-Spoofing Arena',
  headline: 'The Arena reports the share of synthetic clips accepted as genuine on the full corpus. It sets each threshold on DeepVoice.',
  fetch: () => datasetResults('LRLspoof'),
} satisfies Leaderboard;
