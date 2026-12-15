import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const board: Leaderboard = {
  benchmark: 'kernelbenchinternal-xai',
  host: 'xAI',
  static: 'paper',
  url: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf#page=26',
  feed: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf',
  terms: 'xAI published the comparison in section 5.3 of its revised Grok 4.6 model card.',
  headline: 'Accuracy on version 1.1 combines correctness with measured speedup over TF32 PyTorch. The card explicitly names Grok Build for Grok 4.6.',
  harnesses: 'system',
  aliases: { 'Opus 4.8': 'claude-opus-4-8', 'Opus 5': 'claude-opus-5' },
  async fetch() {
    return parseResults(await pdfText(board.feed));
  },
};

export function parseResults(text: string): LeaderboardRow[] {
  const lines = (text.split('\f')[25] ?? '').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const scope = lines.join(' ');
  const axis = lines.indexOf('Accuracy (%)');
  if (axis < 8 || lines.lastIndexOf('Accuracy (%)') !== axis || lines.filter(line => line === '5.3 KernelBenchInternal v1.1').length !== 1 ||
      !scope.includes('We evaluate Grok 4.6 with the Grok Build harness.') || !scope.includes('TF32 PyTorch baseline')) {
    throw new Error('Unexpected xAI section, setup or axis');
  }
  const expected = [
    ['Opus 5 (max)', 48.1],
    ['Kimi K3 (max)', 41.0],
    ['Opus 4.8 (max)', 37.5],
    ['Grok 4.6 (high)', 37.2],
    ['GPT-5.6 Sol (max)', 34.4],
    ['GPT-5.5 (xhigh)', 34.0],
    ['Grok 4.5 (high)', 29.7],
  ] as const;
  const bars = lines.filter(s => /^[A-Za-z].* \d+(?:\.\d+)?%$/.test(s));
  if (bars.length !== expected.length) throw new Error('Unexpected number of xAI bars');
  return expected.map(([label, score], i) => {
    const line = lines[axis - expected.length + i];
    if (line !== bars[i] || line !== label + ' ' + score.toFixed(1) + '%') throw new Error('xAI chart changed');
    const [, model, effort] = /^(.+?)(?: \((max|xhigh|high)\))?$/.exec(label)!;
    return { model, setting: 'v1.1 · ' + effort, score, link: board.url,
      ...(model === 'Grok 4.6' ? { harness: 'Grok Build' } : {}) };
  });
}
export default board;
