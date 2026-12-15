// The Fugu report names its baselines only as Model A, B and C. Keep the published labels unlisted.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const page = 'https://sakana.ai/fugu/';
const board: Leaderboard = {
  benchmark: 'autoresearch',
  url: page,
  feed: page,
  host: 'Sakana AI',
  static: 'paper',
  terms: 'Sakana AI publishes the AutoResearch experiment and its final scores on the public Fugu page.',
  headline: 'Final validation bits per byte in the 123-experiment AutoResearch comparison. Sakana AI anonymizes its three baseline models.',
  stats: {
    bestRun: { name: 'Best single run (bits per byte)', unit: 'score', better: 'lower' },
    spread: { name: 'Reported ± (bits per byte)', unit: 'score', note: 'Sakana AI does not identify the type of uncertainty.' },
  },
  async fetch() {
    const html = await fetchText(page);
    const paragraphs = [...html.matchAll(/<span class="t-en">([\s\S]*?)<\/span>/g)]
      .map(m => text(m[1])).filter(p => p.includes('Using AutoResearch (Karpathy et al.)'));
    const p = paragraphs[0];
    if (paragraphs.length !== 1 || !p.includes('123 experiments over ~14 hours on a single H100 GPU') ||
        !p.includes('mean over three seeds')) throw new Error('Changed Sakana AutoResearch protocol');
    const result = p.match(/Fugu-Ultra finishes with the best mean BPB \((\d+\.\d+) ± (\d+\.\d+)\), ahead of (.+?), and its best single run reaches (\d+\.\d+),/);
    if (!result) throw new Error('Missing Sakana AutoResearch results');
    const [, score, spread, others, bestRun] = result;
    const baselines = [...others.matchAll(/(Model [ABC]) \((\d+\.\d+)\)/g)];
    if (baselines.length !== 3 || new Set(baselines.map(b => b[1])).size !== 3) throw new Error('Changed anonymous baselines');
    const setting = '123 experiments, single H100, about 14 hours';
    return [
      { model: 'Fugu-Ultra', setting, score: Number(score), trials: 3,
        metrics: { spread: Number(spread), bestRun: Number(bestRun) } },
      ...baselines.map(([, model, value]) => ({ model, setting, score: Number(value) })),
    ];
  },
};
export default board;
