import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/bai26e/bai26e.pdf';

const MODELS = ['Diffusion Policy', 'DP3', 'ACT', 'OpenVLA', 'pi0.5'];

const board: Leaderboard = {
  benchmark: 'safelab-robotics',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/bai26e.html',
  feed: FEED,
  terms: 'Table 2 from the SafeLab ICML 2026 paper (PMLR v306, CC BY 4.0).',
  headline: 'Mean Safe Success Rate (SSR, %) averaged across all nine scientific laboratory manipulation task behaviors from Table 2, with Liquid, Actuation, and Spatial domain SSR in parts and mean standard SR in stats.',
  parts: {
    liquidSsr: { name: 'Liquid Handling SSR', unit: '%' },
    actuationSsr: { name: 'Actuation SSR', unit: '%' },
    spatialSsr: { name: 'Spatial Manipulation SSR', unit: '%' },
  },
  stats: {
    meanSr: { name: 'Mean Standard Success Rate (SR)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2\.\s*Main Results on Laboratory Manipulation Tasks/, /\n\s*†/, 7000);
    const srs: number[][] = Array.from({ length: 5 }, () => []);
    const ssrs: number[][] = Array.from({ length: 5 }, () => []);
    for (const line of sec.split(/\r?\n/)) {
      const pairs = [...line.matchAll(/(\d+\.\d+)\s*\/\s*(\d+\.\d+)/g)];
      if (pairs.length !== 5) continue;
      for (let i = 0; i < 5; i++) {
        srs[i].push(Number(pairs[i][1]));
        ssrs[i].push(Number(pairs[i][2]));
      }
    }
    if (ssrs[0].length !== 9) throw new Error('SafeLab Table 2 parse incomplete: ' + ssrs[0].length);
    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    return MODELS.map((name, i) => ({
      model: guardSnapshot(name),
      score: avg(ssrs[i]),
      metrics: {
        liquidSsr: avg(ssrs[i].slice(0, 2)),
        actuationSsr: avg(ssrs[i].slice(2, 5)),
        spatialSsr: avg(ssrs[i].slice(5, 9)),
        meanSr: avg(srs[i]),
      },
    }));
  },
};

export default board;
