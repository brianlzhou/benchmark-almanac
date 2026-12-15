// HippoCamp: personal computer agent benchmark over device-scale multimodal file systems (42.4 GB, 5,863 files).
// Reads the live overall leaderboard HTML table at hippocamp-ai.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardUndated, stripHtml } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://hippocamp-ai.github.io/';

const board: Leaderboard = {
  benchmark: 'hippocamp',
  url: URL,
  feed: URL,
  terms: 'Public GitHub Pages leaderboard published by the HippoCamp authors.',
  harnesses: 'system',
  parts: {
    profilingF1: { name: 'Profiling F1', group: 'Metric' },
    profilingAcc: { name: 'Profiling accuracy', group: 'Metric' },
    factualF1: { name: 'Factual F1', group: 'Metric' },
    factualRetentionAcc: { name: 'Factual retention accuracy', group: 'Metric' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbls = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const target = tbls.find((t) => /Profiling F1/i.test(t) && /Average Score/i.test(t));
    if (!target) throw new Error('HippoCamp overall leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const tr of target.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => stripHtml(c[1]));
      if (cells.length < 9) continue;
      // Rank, Method, Method Release, Backbone Model, Profiling F1, Profiling Acc, Factual F1, Factual Retention Acc, Average Score, [Notes]
      const method = cells[1];
      const backbone = cells[3];
      const avg = Number(cells[8]);
      if (!method || !Number.isFinite(avg)) continue;
      const modelName = backbone && backbone !== '-' ? guardUndated(backbone) : method;
      const harness = backbone && backbone !== '-' ? method : undefined;
      const metrics: Record<string, number> = {};
      const pF1 = Number(cells[4]);
      const pAcc = Number(cells[5]);
      const fF1 = Number(cells[6]);
      const fAcc = Number(cells[7]);
      if (Number.isFinite(pF1)) metrics.profilingF1 = pF1;
      if (Number.isFinite(pAcc)) metrics.profilingAcc = pAcc;
      if (Number.isFinite(fF1)) metrics.factualF1 = fF1;
      if (Number.isFinite(fAcc)) metrics.factualRetentionAcc = fAcc;
      rows.push({
        model: modelName,
        score: avg,
        ...(harness ? { harness } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`HippoCamp returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
