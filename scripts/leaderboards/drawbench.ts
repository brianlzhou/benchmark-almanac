import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://imagen.research.google/';

// The Imagen project page gives the exact numbers behind its DrawBench chart.
// Section 4.3 of Saharia et al. (NeurIPS 2022) describes the aggregation across
// all prompts and raters. Figure 3 also shows GLIDE, without numeric labels.
// Keep a common opponent. Imagen has three separate rates, not a pooled score.
export default {
  benchmark: 'drawbench',
  feed,
  url: feed + '#drawBenchChart',
  static: 'paper',
  terms: 'Google Research publishes the DrawBench comparison on the Imagen project page.',
  headline: 'Raters compared each model with Imagen across DrawBench. The score is the preference rate for image-text alignment. The chart also reports image fidelity and both rates for Imagen in each comparison.',
  stats: {
    fidelity: { name: 'Image fidelity preference vs. Imagen', unit: '%', better: 'higher' },
    imagenAlignment: { name: 'Imagen preference for alignment', unit: '%', better: 'lower' },
    imagenFidelity: { name: 'Imagen preference for fidelity', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    const charts = [...html.matchAll(/const data = \{[\s\S]*?document\.getElementById\('drawBenchChart'\),\s*config/g)];
    if (charts.length !== 1 || !html.includes('VQ-GAN+CLIP, Latent Diffusion Models, and DALL-E 2') ||
        createHash('sha256').update(charts[0][0]).digest('hex') !== '722ed0c667db1c4566587235dca886723c26282417a982f9a7764256be1fde65')
      throw new Error('Missing or changed DrawBench comparison');
    // Read both sides directly. Never execute script or infer ties or complements.
    const pairs = [...charts[0][0].matchAll(/label:\s*'([^']+)',\s*data:\s*\[(\d+\.\d+),\s*(\d+\.\d+)\],[^}]*?stack:\s*"(\w+)"/g)];
    if (pairs.length !== 6) throw new Error('Unexpected DrawBench series count');
    return ['VQ-GAN', 'LDM', 'DALL-E 2'].map((name, i) => {
      const imagen = pairs[2 * i], other = pairs[2 * i + 1];
      if (imagen[1] !== 'Imagen' || other[1] !== name || imagen[4] !== other[4])
        throw new Error('Unexpected DrawBench pair');
      return {
        model: name === 'VQ-GAN' ? 'VQ-GAN+CLIP' : name,
        setting: 'vs. Imagen',
        score: Number(other[2]),
        metrics: {
          fidelity: Number(other[3]),
          imagenAlignment: Number(imagen[2]),
          imagenFidelity: Number(imagen[3]),
        },
      };
    });
  },
} satisfies Leaderboard;
