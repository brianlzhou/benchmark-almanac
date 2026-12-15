// The LaTeXML grid omits these results. Verify the entire reviewed HTML before replaying them.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
const board: Leaderboard = {
  ...{
    benchmark: 'commonsense-t2i',
    url: 'https://arxiv.org/abs/2406.07546',
    feed: 'https://arxiv.org/html/2406.07546',
    terms: 'Results from Table 2, §3.2 of arXiv:2406.07546. The paper lists CC BY-NC-SA 4.0.',
    static: 'paper',
    headline:
      'Table 2 reports paired-prompt accuracy (%) with GPT-4o as evaluator, averaged over four generations. Other columns give the same evaluation under alternative judges.',
    aliases: { 'Flux Dev': 'flux-1-dev' },
    stats: {
      clip: { name: 'CLIP ViT-L/14 accuracy', unit: '%', better: 'higher' },
      gemini: { name: 'Gemini 1.0 Pro Vision accuracy', unit: '%', better: 'higher' },
      gpt4v: { name: 'GPT-4 vision preview accuracy', unit: '%', better: 'higher' },
      gpt4turbo: { name: 'GPT-4 Turbo accuracy', unit: '%', better: 'higher' },
      human: { name: 'Human evaluators accuracy', unit: '%', better: 'higher' },
      humanGain: { name: 'Human accuracy gain over SD 2.1 (points)', unit: 'score', better: 'higher' },
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '0698540e367241caff3fa7aaa8ead57599497cb518469efc7ae4ec7a2aab38d5'
    )
      throw Error('Paper changed. Review the published results again.');
    return [
      {
        model: 'Stable Diffusion 2.1',
        score: 21.0,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 24.67, gemini: 21.67, gpt4v: 15.83, gpt4turbo: 21.17, human: 18.83 },
      },
      {
        model: 'Stable Diffusion XL',
        score: 25.17,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 26.0, gemini: 29.67, gpt4v: 23.5, gpt4turbo: 26.67, human: 24.92, humanGain: 6.09 },
      },
      {
        model: 'Stable Diffusion XL',
        score: 31.67,
        setting: 'Paired negative prompt',
        trials: 4,
        open: true,
        metrics: { clip: 44.83, gpt4v: 23.5, gpt4turbo: 30.67 },
      },
      {
        model: 'Openjourney v4',
        score: 22.33,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 26.83, gemini: 26.67, gpt4v: 18.83, gpt4turbo: 20.17 },
      },
      {
        model: 'Playground v2.5',
        score: 25.83,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 24.83, gemini: 29.0, gpt4v: 18.5, gpt4turbo: 20.33 },
      },
      {
        model: 'LCM Dreamshaper v7',
        score: 23.83,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 23.33, gemini: 23.5, gpt4v: 17.17, gpt4turbo: 20.67 },
      },
      {
        model: 'Stable Diffusion 3 Medium',
        score: 21.67,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 26.17, gpt4v: 22.0, gpt4turbo: 22.83 },
      },
      {
        model: 'Stable Diffusion 3 Medium',
        score: 37.67,
        setting: 'Paired negative prompt',
        trials: 4,
        open: true,
        metrics: { clip: 47.17, gpt4v: 30.0, gpt4turbo: 35.83 },
      },
      {
        model: 'Flux Dev',
        score: 19.0,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 24.5, gpt4v: 24.33, gpt4turbo: 23.83 },
      },
      {
        model: 'Flux Schenel',
        score: 28.0,
        setting: 'Default prompt',
        trials: 4,
        open: true,
        metrics: { clip: 27.5, gpt4v: 29.67, gpt4turbo: 26.17 },
      },
      {
        model: 'DALL-E 3',
        score: 48.83,
        setting: 'Default prompt revision',
        trials: 4,
        open: false,
        metrics: { clip: 40.17, gemini: 45.5, gpt4v: 43.83, gpt4turbo: 45.83, human: 48.92 },
      },
      {
        model: 'DALL-E 3',
        score: 37.5,
        setting: 'Without prompt revision',
        trials: 4,
        open: false,
        metrics: { clip: 34.83, gemini: 36.5, gpt4v: 33.5, gpt4turbo: 35.0, human: 34.0 },
      },
    ];
  },
};
export default board;
