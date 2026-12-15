import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://precise-debugging-benchmark.github.io/leaderboard.html';
type Scores = [number, number, number];

// Supplement PDB-Single with the published ± values in Figure 3(b) of
// arXiv:2604.17338. Apply them only to the exact matching paper results.
const margins = new Map<string, { single: Scores; wild: Scores; spread: Scores }>([
  ['Claude-Sonnet-4.5', { single: [71.8, 81.4, 75.7], wild: [68.7, 77.8, 69.2], spread: [0.9, 0.8, 1.1] }],
  ['Gemini-2.5-Pro', { single: [71.4, 83.5, 78.1], wild: [58.3, 70.5, 68.8], spread: [0.9, 0.7, 1.0] }],
  ['GPT-5.1-Codex', { single: [39.7, 71.7, 76.1], wild: [37.1, 59.1, 68.6], spread: [0.8, 0.9, 1.1] }],
]);

// Read literals only. Reject changes to the column schema and incomplete rows.
function panel(html: string, key: string) {
  const chunks = html.split('const ' + key + ' = [');
  if (chunks.length !== 2) throw new Error('Missing or duplicate PDB panel');
  const end = chunks[1].indexOf('].map(attachLink)');
  if (end < 0) throw new Error('Review PDB panel format');
  const out = new Map<string, Scores>();
  const row = /\{\s*model:\s*"([^"\\\r\n]+)",\s*precision:\s*(\d+(?:\.\d+)?),\s*recall:\s*(\d+(?:\.\d+)?),\s*unit:\s*(\d+(?:\.\d+)?)\s*\}/g;
  const remainder = chunks[1].slice(0, end).replace(row, (_, label: string, p: string, r: string, u: string) => {
    const nums: Scores = [Number(p), Number(r), Number(u)];
    if (!label.trim() || label.trim() !== label || out.has(label) || nums.some(n => n > 100)) {
      throw new Error('Invalid or duplicate PDB row');
    }
    out.set(label, nums);
    return '';
  });
  if (!out.size || /[^\s,]/.test(remainder)) throw new Error('Review PDB source data');
  return out;
}

export default {
  benchmark: 'precise-debugging-benchmark-2026',
  feed,
  url: feed,
  terms: 'The PDB authors publish aggregate scores on their leaderboard and invite submissions. Figure 3(b) in arXiv:2604.17338 supplies the original PDB-Single margins.',
  headline: 'We average bug-level recall for PDB-Single and PDB-Wild with equal weight per evaluation set, using the single-pass results for models tested on both.',
  chart: {
    title: 'PDB-Single precision vs recall',
    x: { key: 'singlePrecision', label: 'Precision', unit: '%', better: 'higher' },
    y: { key: 'single', label: 'Recall', unit: '%', better: 'higher' },
    note: 'The leaderboard plots edit precision against bug recall. This chart includes models that appear on both test sets.',
  },
  parts: {
    single: { name: 'PDB-Single recall', unit: '%', better: 'higher' },
    wild: { name: 'PDB-Wild recall', unit: '%', better: 'higher' },
  },
  stats: {
    singlePrecision: { name: 'PDB-Single precision (ε = 2)', unit: '%', better: 'higher' },
    singleUnit: { name: 'PDB-Single unit-test Pass@1', unit: '%', better: 'higher' },
    wildPrecision: { name: 'PDB-Wild precision (ε = 1)', unit: '%', better: 'higher' },
    wildUnit: { name: 'PDB-Wild unit-test Pass@1', unit: '%', better: 'higher' },
    singlePrecisionMargin: {
      name: 'PDB-Single precision ±',
      unit: 'score',
      note: 'Published ± amount in percentage points. The paper does not specify a confidence level.',
    },
    singleMargin: {
      name: 'PDB-Single recall ±',
      unit: 'score',
      note: 'Published ± amount in percentage points. The paper does not specify a confidence level.',
    },
    singleUnitMargin: {
      name: 'PDB-Single unit-test Pass@1 ±',
      unit: 'score',
      note: 'Published ± amount in percentage points. The paper does not specify a confidence level.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(feed);
    if (!html.includes('>PDB-Single Leaderboard</h2>') || !html.includes('>PDB-Wild Leaderboard</h2>') ||
        !html.includes('data: singleHardData') || !html.includes('data: multiData') ||
        !html.includes('BigCodeBench / LiveCodeBench (n=256) + SWE-smith (n=228)')) {
      throw new Error('Review the PDB evaluation sets');
    }
    const single = panel(html, 'singleHardData');
    const wild = panel(html, 'multiData');
    for (const [id, expected] of margins) {
      if (single.get(id)?.join() !== expected.single.join() || wild.get(id)?.join() !== expected.wild.join()) {
        throw new Error('Verify paper margins against updated PDB results for ' + id);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [label, [singlePrecision, recall, singleUnit]] of single) {
      const other = wild.get(label);
      if (!other) continue;
      const [wildPrecision, wildRecall, wildUnit] = other;
      const metrics: Record<string, number> = {
        singlePrecision, single: recall, singleUnit, wildPrecision, wild: wildRecall, wildUnit,
      };
      const fixed = margins.get(label);
      if (fixed) [metrics.singlePrecisionMargin, metrics.singleMargin, metrics.singleUnitMargin] = fixed.spread;
      const model = label === 'Gemini-2.5-Pro' ? 'Gemini-2.5-Pro — edition unspecified' : label;
      rows.push({ model, setting: 'Single-pass debugging', score: (recall + wildRecall) / 2, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
