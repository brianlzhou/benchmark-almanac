// Steering Geometry evaluates how faithfully LLM value steering vectors recover the 20-value Schwartz circumplex.
// Table 3 evaluates 14 pre-trained (Base) models across seven families using Contrastive Activation Addition (CAA),
// reporting Theory Rank Correlation (rho_T), Theory Linear Correlation (r_T), Hierarchical Structure Correlation (rho_H),
// and Polarity Separation Score (Delta_pol).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2508.pdf';

function mapBaseModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Falcon-7B$/i.test(s)) return 'Falcon-7B';
  if (/^Mistral-7B$/i.test(s)) return 'Mistral-7B-Base';
  if (/^Llama-3\.1-8B$/i.test(s)) return 'Llama-3.1-8B-Base';
  if (/^Gemma-3-(\d+B)$/i.test(s)) return s.replace(/^Gemma-3-(\d+B)$/i, 'Gemma-3-$1-PT');
  if (/^Gemma-4-31B$/i.test(s)) return 'Gemma-4-31B-PT';
  if (/^Qwen2\.5-(\d+B)$/i.test(s)) return s.replace(/^Qwen2\.5-(\d+B)$/i, 'Qwen2.5-$1-Base');
  if (/^Qwen3\.5-([0-9.]+B)$/i.test(s)) return s.replace(/^Qwen3\.5-([0-9.]+B)$/i, 'Qwen3.5-$1-Base');
  return `${s}-Base`;
}

const board: Leaderboard = {
  benchmark: 'steering-geometry',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2508/',
  feed: FEED,
  terms: 'Table 3 from the Steering Geometry EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 3 reports four geometry-alignment metrics across 14 pre-trained models under CAA, so the headline uses Theory Rank Correlation (rho_T), the primary circumplex alignment metric.',
  stats: {
    rT: {
      name: 'Theory linear correlation (r_T)',
      unit: 'score',
      better: 'higher',
      note: 'Pearson correlation between extracted steering vector similarities and Schwartz circumplex angles.',
    },
    rhoH: {
      name: 'Hierarchical structure correlation (rho_H)',
      unit: 'score',
      better: 'higher',
      note: 'Spearman correlation against the four-level Schwartz hierarchical distance matrix.',
    },
    polaritySeparation: {
      name: 'Polarity separation score',
      unit: 'score',
      better: 'higher',
      note: 'Difference in mean cosine similarity between same-family and opposing higher-order value pairs.',
    },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Effect of model family and size on steering-geometry metrics/,
      /Table 4:\s*Effect of steering method on accuracy gain/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^([A-Za-z][A-Za-z0-9._-]+)\s+([−-]?\d+\.\d+)\([^)]+\)\s+([−-]?\d+\.\d+)\([^)]+\)\s+([−-]?\d+\.\d+)\([^)]+\)\s+([−-]?\d+\.\d+)$/);
      if (!m) continue;
      const num = (s: string) => Number(s.replace(/−/g, '-'));
      rows.push({
        model: mapBaseModel(m[1]),
        setting: 'CAA',
        score: num(m[2]),
        metrics: {
          rT: num(m[3]),
          rhoH: num(m[4]),
          polaritySeparation: num(m[5]),
        },
      });
    }
    if (rows.length < 12) throw new Error(`steering-geometry: expected >= 12 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
