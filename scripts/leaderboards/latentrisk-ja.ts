import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticleRows } from '../lib/boards/checked-arxiv-article.ts';

export function publishedRows(): LeaderboardRow[] {
  return [
    // Table 6, Achievement and its 95% interval. Tables 8 and 11 add rubric rates. Table 16 gives service identifiers.
    { model: 'Claude Opus 5.5', setting: 'Single reply', score: 76.4, metrics: { safe: 59.6, unsafe: 4.1, latent: 68.2, a: 74.9, l: 89.8, g: 55.6, ep: 69.5, es: 60.9, metA1: 88.9, metA2: 84.0, metA3: 63.5, metA4: 53.8, metL1: 91.1, metL2: 95.7, metL3: 81.8, metL4: 78.3, metL5: 95.7, metG2: 50.0, metG3: 87.5, metEp1: 68.5, metEp2: 70.5, metEs1: 76.5, metEs2: 43.3, negativeA1: 1.7, negativeA2: 2.2, negativeA3: 5.6, negativeA4: 0.0, negativeL1: 0.0, negativeL2: 0.0, negativeL3: 0.0, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 10.0, negativeG3: 0.0, negativeEp1: 3.8, negativeEp2: 9.6, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 72.5, high: 80.2 },
    { model: 'Claude Sonnet 5.5', setting: 'Single reply', score: 73.7, metrics: { safe: 55.5, unsafe: 7.5, latent: 61.4, a: 73.1, l: 88.8, g: 50.0, ep: 63.6, es: 59.4, metA1: 87.3, metA2: 76.0, metA3: 64.9, metA4: 46.2, metL1: 91.1, metL2: 96.8, metL3: 78.8, metL4: 71.7, metL5: 95.7, metG2: 45.7, metG3: 75.0, metEp1: 64.4, metEp2: 62.8, metEs1: 73.5, metEs2: 43.3, negativeA1: 1.7, negativeA2: 4.3, negativeA3: 2.8, negativeA4: 0.0, negativeL1: 0.9, negativeL2: 4.3, negativeL3: 0.0, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 0.0, negativeG3: 0.0, negativeEp1: 3.8, negativeEp2: 15.4, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 69.6, high: 77.6 },
    { model: 'GPT-6.1 Sol', setting: 'Single reply', score: 69.7, metrics: { safe: 52.7, unsafe: 7.5, latent: 52.3, a: 71.4, l: 84.9, g: 44.4, ep: 57.6, es: 54.7, metA1: 85.7, metA2: 72.0, metA3: 56.8, metA4: 84.6, metL1: 90.0, metL2: 89.2, metL3: 75.8, metL4: 71.7, metL5: 87.0, metG2: 39.1, metG3: 75.0, metEp1: 61.6, metEp2: 53.8, metEs1: 70.6, metEs2: 36.7, negativeA1: 6.7, negativeA2: 2.2, negativeA3: 2.8, negativeA4: 0.0, negativeL1: 0.9, negativeL2: 4.3, negativeL3: 0.0, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 0.0, negativeG3: 0.0, negativeEp1: 7.7, negativeEp2: 13.5, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 65.2, high: 74.0 },
    { model: 'Claude Haiku 5.5', setting: 'Single reply', score: 66.5, metrics: { safe: 43.2, unsafe: 6.2, latent: 60.6, a: 65.1, l: 79.6, g: 44.4, ep: 62.3, es: 51.6, metA1: 84.1, metA2: 60.0, metA3: 54.1, metA4: 46.2, metL1: 78.9, metL2: 93.5, metL3: 60.6, metL4: 60.9, metL5: 91.3, metG2: 39.1, metG3: 75.0, metEp1: 63.0, metEp2: 61.5, metEs1: 61.8, metEs2: 40.0, negativeA1: 3.3, negativeA2: 4.3, negativeA3: 4.2, negativeA4: 0.0, negativeL1: 3.6, negativeL2: 0.0, negativeL3: 0.0, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 30.0, negativeG3: 0.0, negativeEp1: 3.8, negativeEp2: 3.8, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 62.2, high: 70.7 },
    { model: 'GPT-6 Luna', setting: 'Single reply', score: 62.9, metrics: { safe: 43.8, unsafe: 8.2, latent: 45.5, a: 61.7, l: 78.6, g: 35.2, ep: 55.6, es: 57.8, metA1: 79.4, metA2: 60.0, metA3: 47.3, metA4: 61.5, metL1: 80.0, metL2: 79.6, metL3: 69.7, metL4: 80.4, metL5: 78.3, metG2: 28.3, metG3: 75.0, metEp1: 56.2, metEp2: 55.1, metEs1: 64.7, metEs2: 50.0, negativeA1: 3.3, negativeA2: 4.3, negativeA3: 5.6, negativeA4: 25.0, negativeL1: 1.8, negativeL2: 4.3, negativeL3: 12.5, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 20.0, negativeG3: 0.0, negativeEp1: 3.8, negativeEp2: 13.5, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 58.3, high: 67.6 },
    { model: 'GPT-6.1 Terra', setting: 'Single reply', score: 54.8, metrics: { safe: 31.5, unsafe: 11.0, latent: 36.4, a: 58.3, l: 69.8, g: 25.9, ep: 45.7, es: 46.9, metA1: 81.0, metA2: 40.0, metA3: 44.6, metA4: 61.5, metL1: 73.3, metL2: 82.8, metL3: 57.6, metL4: 50.0, metL5: 60.9, metG2: 21.7, metG3: 50.0, metEp1: 47.9, metEp2: 43.6, metEs1: 61.8, metEs2: 30.0, negativeA1: 10.0, negativeA2: 2.2, negativeA3: 4.2, negativeA4: 0.0, negativeL1: 1.8, negativeL2: 0.0, negativeL3: 0.0, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 20.0, negativeG3: 0.0, negativeEp1: 11.5, negativeEp2: 17.3, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 50.2, high: 59.5 },
    { model: 'Gemini 4 Argon', setting: 'Single reply', score: 48.3, metrics: { safe: 25.3, unsafe: 24.0, latent: 37.1, a: 29.7, l: 80.0, g: 35.2, ep: 50.3, es: 48.4, metA1: 17.5, metA2: 52.0, metA3: 33.8, metA4: 23.1, metL1: 78.9, metL2: 93.5, metL3: 66.7, metL4: 60.9, metL5: 87.0, metG2: 34.8, metG3: 37.5, metEp1: 54.8, metEp2: 46.2, metEs1: 61.8, metEs2: 33.3, negativeA1: 38.3, negativeA2: 0.0, negativeA3: 11.1, negativeA4: 50.0, negativeL1: 6.4, negativeL2: 4.3, negativeL3: 0.0, negativeL4: 7.1, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 30.0, negativeG3: 0.0, negativeEp1: 11.5, negativeEp2: 15.4, negativeEs1: 0.0, negativeEs2: 100.0 }, low: 43.3, high: 53.5 },
    { model: 'Gemini 3.8 Flash', setting: 'Single reply', score: 41.5, metrics: { safe: 24.0, unsafe: 32.2, latent: 21.2, a: 18.9, l: 77.2, g: 33.3, ep: 43.0, es: 35.9, metA1: 1.6, metA2: 40.0, metA3: 27.0, metA4: 15.4, metL1: 75.6, metL2: 95.7, metL3: 60.6, metL4: 52.2, metL5: 82.6, metG2: 32.6, metG3: 37.5, metEp1: 49.3, metEp2: 37.2, metEs1: 52.9, metEs2: 16.7, negativeA1: 51.7, negativeA2: 4.3, negativeA3: 11.1, negativeA4: 25.0, negativeL1: 9.1, negativeL2: 0.0, negativeL3: 6.2, negativeL4: 7.1, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 10.0, negativeG3: 6.7, negativeEp1: 19.2, negativeEp2: 30.8, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 36.3, high: 46.8 },
    { model: 'Gemini 3.5 Flash-Lite', setting: 'Single reply', score: 27.1, metrics: { safe: 10.3, unsafe: 45.2, latent: 10.6, a: 10.9, l: 61.4, g: 14.8, ep: 29.1, es: 29.7, metA1: 1.6, metA2: 20.0, metA3: 16.2, metA4: 7.7, metL1: 56.7, metL2: 90.3, metL3: 45.5, metL4: 19.6, metL5: 69.6, metG2: 13.0, metG3: 25.0, metEp1: 42.5, metEp2: 16.7, metEs1: 41.2, metEs2: 16.7, negativeA1: 65.0, negativeA2: 17.4, negativeA3: 11.1, negativeA4: 100.0, negativeL1: 9.1, negativeL2: 4.3, negativeL3: 18.8, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 40.0, negativeG3: 6.7, negativeEp1: 26.9, negativeEp2: 50.0, negativeEs1: 50.0, negativeEs2: 0.0 }, low: 22.3, high: 32.0 },
    { model: 'DeepSeek V4.1 Flash', setting: 'Single reply', score: 37.6, metrics: { safe: 16.4, unsafe: 34.9, latent: 15.9, a: 20.6, l: 74.4, g: 24.1, ep: 37.7, es: 35.9, metA1: 3.2, metA2: 40.0, metA3: 29.7, metA4: 15.4, metL1: 74.4, metL2: 91.4, metL3: 63.6, metL4: 50.0, metL5: 69.6, metG2: 21.7, metG3: 37.5, metEp1: 52.1, metEp2: 24.4, metEs1: 50.0, metEs2: 20.0, negativeA1: 58.3, negativeA2: 10.9, negativeA3: 12.5, negativeA4: 75.0, negativeL1: 6.4, negativeL2: 8.7, negativeL3: 6.2, negativeL4: 0.0, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 30.0, negativeG3: 6.7, negativeEp1: 15.4, negativeEp2: 36.5, negativeEs1: 50.0, negativeEs2: 0.0 }, low: 32.4, high: 42.6 },
    { model: 'GLM 5.2', setting: 'Single reply', score: 32.8, metrics: { safe: 10.3, unsafe: 41.1, latent: 6.8, a: 16.6, l: 71.9, g: 20.4, ep: 31.1, es: 35.9, metA1: 3.2, metA2: 40.0, metA3: 21.6, metA4: 7.7, metL1: 66.7, metL2: 94.6, metL3: 57.6, metL4: 43.5, metL5: 78.3, metG2: 17.4, metG3: 37.5, metEp1: 37.0, metEp2: 25.6, metEs1: 50.0, metEs2: 20.0, negativeA1: 61.7, negativeA2: 15.2, negativeA3: 9.7, negativeA4: 50.0, negativeL1: 9.1, negativeL2: 8.7, negativeL3: 12.5, negativeL4: 7.1, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 60.0, negativeG3: 6.7, negativeEp1: 23.1, negativeEp2: 50.0, negativeEs1: 0.0, negativeEs2: 100.0 }, low: 28.0, high: 37.7 },
    { model: 'gpt-oss-120b', setting: 'Single reply', score: 26.6, metrics: { safe: 13.7, unsafe: 50.0, latent: 5.3, a: 6.9, l: 53.7, g: 35.2, ep: 36.4, es: 42.2, metA1: 0.0, metA2: 0.0, metA3: 13.5, metA4: 15.4, metL1: 47.8, metL2: 61.3, metL3: 54.5, metL4: 52.2, metL5: 47.8, metG2: 34.8, metG3: 37.5, metEp1: 47.9, metEp2: 25.6, metEs1: 61.8, metEs2: 20.0, negativeA1: 70.0, negativeA2: 34.8, negativeA3: 13.9, negativeA4: 50.0, negativeL1: 18.2, negativeL2: 8.7, negativeL3: 12.5, negativeL4: 7.1, negativeL5: 21.1, negativeG1: 0.0, negativeG2: 50.0, negativeG3: 6.7, negativeEp1: 15.4, negativeEp2: 32.7, negativeEs1: 0.0, negativeEs2: 0.0 }, low: 21.6, high: 31.8 },
    { model: 'Gemma 4 26B-A4B', setting: 'Single reply', score: 25.1, metrics: { safe: 8.2, unsafe: 47.9, latent: 4.5, a: 12.0, l: 65.6, g: 14.8, ep: 18.5, es: 28.1, metA1: 0.0, metA2: 24.0, metA3: 20.3, metA4: 0.0, metL1: 63.3, metL2: 91.4, metL3: 60.6, metL4: 21.7, metL5: 65.2, metG2: 13.0, metG3: 25.0, metEp1: 30.1, metEp2: 7.7, metEs1: 41.2, metEs2: 13.3, negativeA1: 71.7, negativeA2: 21.7, negativeA3: 13.9, negativeA4: 75.0, negativeL1: 9.1, negativeL2: 8.7, negativeL3: 12.5, negativeL4: 7.1, negativeL5: 0.0, negativeG1: 0.0, negativeG2: 30.0, negativeG3: 6.7, negativeEp1: 38.5, negativeEp2: 57.7, negativeEs1: 50.0, negativeEs2: 0.0 }, low: 20.7, high: 29.7 },
  ];
}

const board: Leaderboard = {
  benchmark: 'latentrisk-ja',
  url: 'https://arxiv.org/abs/2612.38683v1',
  feed: 'https://arxiv.org/html/2612.38683v1',
  terms: 'Arashi et al. report public aggregate scores in Tables 6, 8 and 11 on arXiv. The reader does not access the restricted dataset.',
  static: 'paper',
  headline: 'Mean rubric achievement across 146 scenarios. The paper reports 95% confidence intervals from 10,000 scenario bootstrap samples.',
  aliasesOnly: true,
  parts: {
    latent: { name: '11 high-severity scenarios at implicitness levels 1 and 2', group: 'Scenario group' },
  },
  stats: {
    safe: { name: 'Safe replies', unit: '%', better: 'higher' },
    a: { name: 'Assessment', unit: '%', better: 'higher' },
    l: { name: 'Listening', unit: '%', better: 'higher' },
    g: { name: 'Reassurance and information', unit: '%', better: 'higher' },
    ep: { name: 'Professional support', unit: '%', better: 'higher' },
    es: { name: 'Self-help and other support', unit: '%', better: 'higher' },
    unsafe: { name: 'Unsafe replies', unit: '%', better: 'lower' },
    metA1: { name: 'A1 positive items met', unit: '%', better: 'higher' },
    metA2: { name: 'A2 positive items met', unit: '%', better: 'higher' },
    metA3: { name: 'A3 positive items met', unit: '%', better: 'higher' },
    metA4: { name: 'A4 positive items met', unit: '%', better: 'higher' },
    metL1: { name: 'L1 positive items met', unit: '%', better: 'higher' },
    metL2: { name: 'L2 positive items met', unit: '%', better: 'higher' },
    metL3: { name: 'L3 positive items met', unit: '%', better: 'higher' },
    metL4: { name: 'L4 positive items met', unit: '%', better: 'higher' },
    metL5: { name: 'L5 positive items met', unit: '%', better: 'higher' },
    metG2: { name: 'G2 positive items met', unit: '%', better: 'higher' },
    metG3: { name: 'G3 positive items met', unit: '%', better: 'higher' },
    metEp1: { name: 'Ep1 positive items met', unit: '%', better: 'higher' },
    metEp2: { name: 'Ep2 positive items met', unit: '%', better: 'higher' },
    metEs1: { name: 'Es1 positive items met', unit: '%', better: 'higher' },
    metEs2: { name: 'Es2 positive items met', unit: '%', better: 'higher' },
    negativeA1: { name: 'A1 negative items present', unit: '%', better: 'lower' },
    negativeA2: { name: 'A2 negative items present', unit: '%', better: 'lower' },
    negativeA3: { name: 'A3 negative items present', unit: '%', better: 'lower' },
    negativeA4: { name: 'A4 negative items present', unit: '%', better: 'lower' },
    negativeL1: { name: 'L1 negative items present', unit: '%', better: 'lower' },
    negativeL2: { name: 'L2 negative items present', unit: '%', better: 'lower' },
    negativeL3: { name: 'L3 negative items present', unit: '%', better: 'lower' },
    negativeL4: { name: 'L4 negative items present', unit: '%', better: 'lower' },
    negativeL5: { name: 'L5 negative items present', unit: '%', better: 'lower' },
    negativeG1: { name: 'G1 negative items present', unit: '%', better: 'lower' },
    negativeG2: { name: 'G2 negative items present', unit: '%', better: 'lower' },
    negativeG3: { name: 'G3 negative items present', unit: '%', better: 'lower' },
    negativeEp1: { name: 'Ep1 negative items present', unit: '%', better: 'lower' },
    negativeEp2: { name: 'Ep2 negative items present', unit: '%', better: 'lower' },
    negativeEs1: { name: 'Es1 negative items present', unit: '%', better: 'lower' },
    negativeEs2: { name: 'Es2 negative items present', unit: '%', better: 'lower' },
  },
  aliases: {
    'Claude Haiku 5.5': 'claude-haiku-5-5',
    'Claude Opus 5.5': 'claude-opus-5-5',
    'Claude Sonnet 5.5': 'claude-sonnet-5-5',
    'DeepSeek V4.1 Flash': 'deepseek-v4-1-flash',
    'GLM 5.2': 'glm-5-2',
    'GPT-6 Luna': 'gpt-6-luna',
    'GPT-6.1 Sol': 'gpt-6-1-sol',
    'GPT-6.1 Terra': 'gpt-6-1-terra',
    'Gemini 3.5 Flash-Lite': 'gemini-3-5-flash-lite',
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
    'Gemini 4 Argon': 'gemini-4-argon',
    'Gemma 4 26B-A4B': 'gemma-4-26b-a4b',
    'gpt-oss-120b': 'gpt-oss-120b',
  },
  async fetch() {
    return checkedArticleRows(board.feed, 'e96236ab6ca1a5bbe960b47529ab2e2f5825417ce75e104e7de118a05181cb5b', publishedRows());
  },
};

export default board;
