import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const board: Leaderboard = {
  benchmark: 'mts-eval-xai',
  host: 'xAI',
  static: 'paper',
  url: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf#page=24',
  feed: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf',
  terms: 'xAI published the comparison in section 5.1 of its revised Grok 4.6 model card.',
  headline: 'Percent correct on the standard non-GPU suite under fixed time and token budgets. xAI used Grok Build for Grok 4.6. The two GPT results exclude refusals.',
  harnesses: 'system',
  aliases: { 'Opus 4.8': 'claude-opus-4-8', 'Opus 5': 'claude-opus-5' },
  stats: { refusals: { name: 'Refused tasks excluded', unit: 'count' } },
  async fetch() {
    return parseResults(await pdfText(board.feed));
  },
};

export function parseResults(text: string): LeaderboardRow[] {
  const lines = (text.split('\f')[23] ?? '').split('\n').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const scope = lines.join(' ');
  const axis = lines.indexOf('% Correct');
  if (axis < 8 || lines.lastIndexOf('% Correct') !== axis || lines.filter(line => line === '5.1 SpaceXAI MTS Eval').length !== 1 ||
      !scope.includes('We evaluate Grok 4.6 with the Grok Build harness.') || !scope.includes('standard (non-GPU) suite')) {
    throw new Error('Unexpected xAI section, setup or axis');
  }
  if (!scope.includes('GPT-5.6 Sol refused 2/29 tasks and GPT-5.5 refused 1; scores for those models exclude the refused tasks.')) {
    throw new Error('Changed treatment of refusals');
  }
  const expected = [
    ['Grok 4.6 (high)', 61.1],
    ['Grok 4.5 (high)', 57.1],
    ['Opus 4.8 (max)', 55.8],
    ['Opus 5 (max)', 52.6],
    ['GPT-5.6 Sol (xhigh)', 52.1],
    ['GPT-5.5 (xhigh)', 46.4],
    ['Grok 4.3', 40.6],
  ] as const;
  const bars = lines.filter(s => /^[A-Za-z].* \d+(?:\.\d+)?%$/.test(s));
  if (bars.length !== expected.length) throw new Error('Unexpected number of xAI bars');
  return expected.map(([label, score], i) => {
    const line = lines[axis - expected.length + i];
    if (line !== bars[i] || line !== label + ' ' + score.toFixed(1) + '%') throw new Error('xAI chart changed');
    const [, model, effort] = /^(.+?)(?: \((max|xhigh|high)\))?$/.exec(label)!;
    const refusals = model === 'GPT-5.6 Sol' ? 2 : model === 'GPT-5.5' ? 1 : undefined;
    const setting = ['Standard non-GPU', effort, refusals && (29 - refusals) + ' tasks scored'].filter(Boolean).join(' · ');
    return {
      model, setting, score, link: board.url,
      ...(model === 'Grok 4.6' ? { harness: 'Grok Build' } : {}),
      ...(refusals ? { metrics: { refusals } } : {}),
    };
  });
}
export default board;
