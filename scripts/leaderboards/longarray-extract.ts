// LandingAI reports its November run alongside eleven systems from Extend.
// This article covers all 45 documents. OmniExtractBench uses a 42-document subset.
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const figure = 'https://www.landing.ai/images/posts/longarray-bench-results-landingai/speed-vs-accuracy.svg';
const report = 'https://www.landing.ai/blog/longarray-bench-results-landingai';
const run = 'https://github.com/landing-ai/agentic-document-extraction-benchmarks/tree/4a27c107a9aa8b56c9540a681733dec069667bd2/benchmarks/longarray-extract';
const ade = 'LandingAI Parse + Extract';
const standalone = new Set(['Claude Opus 4.7', 'Gemini 3.1 Pro', 'GPT-5.5', 'Gemini 3.5 Flash']);
const systems = new Set([ade, ...standalone, 'Extend MAX', 'Reducto Deep Extract', 'Reducto Standard',
  'Pulse Effort', 'Pulse Auto', 'LlamaParse Agentic', 'LlamaParse Standard']);

// Each point in the SVG has a text title. Its description repeats the pairs in rank order.
export function longArrayRows(svg: string): LeaderboardRow[] {
  const desc = svg.match(/<desc id="d">Scatter of 12 systems, mean wall-clock seconds per document against mean per-document accuracy: ([^<]+)\.<\/desc>/)?.[1];
  const points = [...svg.matchAll(/<circle\b[^>]*><title>([^<]+)<\/title><\/circle>/g)];
  if (!desc || points.length !== systems.size || (svg.match(/<\/circle>/g) ?? []).length !== systems.size)
    throw new Error('Review LongArray-Extract figure scope');
  const remaining = new Set(systems);
  const rows = points.map<LeaderboardRow>(([, title]) => {
    const [, model, pct, time] = /^([^:]+): (\d+(?:\.\d+)?)% at (\d+)s$/.exec(title) ?? [];
    const score = Number(pct);
    const seconds = Number(time);
    if (!remaining.delete(model) || !(score >= 0 && score <= 100) || !Number.isSafeInteger(seconds) || seconds < 1)
      throw new Error('Review LongArray-Extract point');
    // Only the five systems in the standalone comparison have published completion counts.
    const row: LeaderboardRow = { model, score, metrics: { seconds }, setting: 'Reported by Extend' };
    if (standalone.has(model)) {
      row.setting = 'Standalone model, reported by Extend';
      row.metrics = { seconds, completed: 45 };
    }
    if (model === ade) {
      if (score !== 99.04 || seconds !== 457) throw new Error('Review LandingAI run and associated tables');
      row.setting = 'DPT-3 Pro and Extract, standard tier';
      row.date = '2026-11-23';
      row.link = run;
      row.cost = 150.84;
      row.metrics = { seconds, completed: 45 };
    }
    return row;
  }).sort((a, b) => b.score - a.score);
  if (desc !== rows.map(r => r.model + ' ' + r.score + '% at ' + r.metrics!.seconds + 's').join('; '))
    throw new Error('LongArray-Extract figure and description disagree');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'longarray-extract',
  static: 'paper',
  host: 'LandingAI',
  url: report,
  feed: figure,
  terms: 'Public results figure and run report from LandingAI. The dataset has a separate CC BY 4.0 license.',
  costPer: 'run',
  chart: {
    title: 'Speed and accuracy',
    x: { key: 'seconds', label: 'Mean time per document', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Mean accuracy per document', unit: '%', better: 'higher' },
    frontier: false,
    note: 'LandingAI timed four documents in parallel and included queue time. Extend did not specify how it timed the other systems.',
  },
  stats: {
    seconds: { name: 'Mean time per document', unit: 'seconds', better: 'lower' },
    completed: { name: 'Documents completed', unit: 'count', better: 'higher', note: 'Out of 45 documents.' },
  },
  async fetch() {
    const image = Buffer.from(await fetchBytes(figure));
    if (createHash('sha256').update(image).digest('hex') !== 'db3f2d503d92a318b404af2a6b2602154815bb11a7aa833fa9496238fa9de9cd')
      throw new Error('LongArray-Extract figure changed. Review its systems, dates and supporting results.');
    return longArrayRows(image.toString('utf8'));
  },
};

export default board;
