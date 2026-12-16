import type { Leaderboard } from './types.ts';
import { datasetResults, speechSource } from '../lib/boards/speech-anti-spoofing.ts';

export default {
  benchmark: 'echo-of-dysarthria',
  ...speechSource,
  host: 'Speech Anti-Spoofing Arena',
  headline: 'The Arena reports one equal error rate over 136,227 English, Russian and Chinese clips. Its maintainers run this private test.',
  fetch: () => datasetResults('EchoOfDysarthria'),
} satisfies Leaderboard;
