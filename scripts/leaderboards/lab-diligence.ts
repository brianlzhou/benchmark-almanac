// Harvey, Post-Training RLM Agents for End-to-End M&A Diligence.
// The SVGs draw even the numbers as paths. Check the original files before
// returning the printed labels. Only the 50-room evaluation is comparable.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes, fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://www.harvey.ai/blog/post-training-rlm-agents-for-m-and-a-diligence';
const base = 'https://cdn.sanity.io/images/07s0r5r6/production/';
const figures = [
  ['84a2737990c5f3f6f8e7380f8e3f66558342e87b-1920x1367.svg', '25a717636558e4cb9e551f6ad6d319be4cbc0b5412e4df5dee544ceebb820f55'],
  ['ce90f5aedb7372399fe130ff03f5d6153dfa330f-1920x1172.svg', 'a5b33e1a32e6d2ac939075f4b556c6468fc40b4dc67401a6c4503ccdd261e7c8'],
  ['c08d03e80f641b92339ab1c46c267110df03416e-1920x847.svg', '7246ce0750f815205e95d4bf7212b259b51efb2649bfd6e7f420a484901ef063'],
  ['9128f9ba1c9df95e3c3b0e3888ebbd6ca94b4d37-1920x426.svg', '509a1cf99a504edb14b88795243bab1a3847d974f214e67a7da28e9c41db55da'],
];
// Figure 6, grey (tool loop) and black (RLM) values for each root.
const pairs: [string, number, number][] = [
  ['Claude Opus 5', 42.5, 77.6], ['Grok 4.5', 22.8, 68.4], ['GPT-5.6 Sol', 16.6, 67.7],
  ['GLM-5.2', 15.1, 65.4], ['Kimi K3', 23.7, 59.0], ['Muse Spark 1.1', 27.0, 56.5],
  ['DeepSeek V4 Flash', 15.6, 42.3],
];
const tool = 'Standard tool loop';
const sub = 'Qwen3.6-35B-A3B';
function rlm(model: string, score: number, variant?: string): LeaderboardRow {
  return {model, models: [model, sub], harness: 'Harvey RLM', score,
    setting: [variant, 'Depth 1', sub + ' sub-agents'].filter(Boolean).join(', ')};
}
const board: Leaderboard = {
  benchmark: 'lab-diligence', url: feed, feed, static: 'paper',
  terms: 'Harvey publishes the pass rates and agent behavior on its public research blog.',
  headline: 'Mean rubric criteria pass rate across 50 held-out LAB Diligence data rooms. Harvey’s RLM systems use a root agent and Qwen3.6-35B-A3B sub-agents.',
  harnesses: 'system', reference: [tool],
  stats: {
    coverage: {name: 'Mean document coverage', unit: '%', better: 'higher'},
    calls: {name: 'Mean sub-agent calls per room', unit: 'count'},
    callsPerTurn: {name: 'Sub-agent calls per delegating turn', unit: 'count'},
  },
  async fetch() {
    const html = await fetchText(feed);
    const article = text(html);
    if (!article.includes('All other results use the 50-room hold-out set') ||
        !article.includes('depth-1, Qwen3.6-35B-A3B sub-agents') ||
        !article.includes('Claude Code passes 24.6% of criteria and Codex 12.0%') ||
        !article.includes('the final checkpoint scores 63.0% against 29.9% for the base model')) {
      throw new Error('Review LAB Diligence protocols');
    }
    for (const [file, sha] of figures) {
      if (!html.includes(base + file) || createHash('sha256').update(new Uint8Array(await fetchBytes(base + file))).digest('hex') !== sha) {
        throw new Error('Review changed LAB Diligence figure ' + file);
      }
    }
    const rows: LeaderboardRow[] = pairs.flatMap(([model, score, recursive]) => [
      {model, score, harness: tool}, rlm(model, recursive),
    ]);
    // Figure 1 also shows two starred 20-room GLM scores. Omit both.
    rows.push(
      { model: 'Claude Opus 5', harness: 'Claude Code', setting: 'Web tools disabled', score: 24.6 },
      { model: 'GPT-5.6 Sol', harness: 'Codex', setting: 'Web tools disabled', score: 12.0 },
      // Figure 12b and Table 2. Keep the privately trained root distinct.
      { ...rlm('Qwen3.5-122B-A10B', 29.9, 'Base root'), metrics: {coverage: 62, calls: 842, callsPerTurn: 57} },
      { ...rlm('Qwen3.5-122B-A10B (RL)', 63.0, 'GRPO final checkpoint'), metrics: {coverage: 96, calls: 1379, callsPerTurn: 109} },
    );
    return rows;
  },
};
export default board;
