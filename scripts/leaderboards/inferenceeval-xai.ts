import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const board: Leaderboard = {
  benchmark: 'inferenceeval-xai',
  host: 'xAI',
  static: 'paper',
  url: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf#page=25',
  feed: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf',
  terms: 'xAI published the comparison in section 5.2 of its revised Grok 4.6 model card.',
  headline: 'Accuracy combines hidden GPU tests with an integration requirement and a check of the production contract. The task specification names Grok Build.',
  harnesses: 'system',
  aliases: { 'Opus 4.8': 'claude-opus-4-8', 'Opus 5': 'claude-opus-5' },
  async fetch() {
    return parseResults(await pdfText(board.feed));
  },
};

export function parseResults(text: string): LeaderboardRow[] {
  const lines = (text.split('\f')[24] ?? '').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const scope = lines.join(' ');
  const axis = lines.indexOf('Accuracy (%)');
  if (axis < 8 || lines.lastIndexOf('Accuracy (%)') !== axis || lines.filter(line => line === '5.2 InferenceEval').length !== 1 ||
      !scope.includes('We evaluate Grok 4.6 with the Grok Build harness.') || !scope.includes('patch under the Grok Build harness')) {
    throw new Error('Unexpected xAI section, setup or axis');
  }
  const expected = [
    ['Grok 4.6 (high)', 46.9],
    ['GPT-5.6 Sol (max)', 44.1],
    ['Opus 5 (max)', 43.0],
    ['Grok 4.5 (high)', 41.3],
    ['Opus 4.8 (max)', 40.7],
    ['Kimi K3 (max)', 39.8],
    ['GPT-5.5 (xhigh)', 38.9],
  ] as const;
  const bars = lines.filter(s => /^[A-Za-z].* \d+(?:\.\d+)?%$/.test(s));
  if (bars.length !== expected.length) throw new Error('Unexpected number of xAI bars');
  return expected.map(([label, score], i) => {
    const line = lines[axis - expected.length + i];
    if (line !== bars[i] || line !== label + ' ' + score.toFixed(1) + '%') throw new Error('xAI chart changed');
    const [, model, effort] = /^(.+?)(?: \((max|xhigh|high)\))?$/.exec(label)!;
    return { model, setting: effort, score, link: board.url, harness: 'Grok Build' };
  });
}
export default board;
