import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2609.39147';

function cleanModel(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'mindworldbench',
  url: 'https://arxiv.org/abs/2609.39147',
  feed: FEED,
  static: 'paper',
  terms: 'Main evaluation table published in the MindWorldBench paper on arXiv (2609.39147).',
  headline: 'Intention Accuracy (%) on MindWorldBench (Table 3), reported alongside World-State Maintenance (%), Visual Quality (1 to 5), Commonsense Plausibility (1 to 5) and model parameter counts.',
  aliases: {
    'Veo3.1': 'veo-3-1-audio',
    'Seedance1.5Pro': 'seedance-v1-5-pro',
    Gen4: 'runway-gen-4',
    'Hailuo2.3': 'hailuo-2-3',
    'LTX2.3': 'ltx-2-3',
  },
  parts: {
    worldStateMaintenance: 'World-State Maintenance',
  },
  stats: {
    visualQuality: {
      name: 'Visual quality',
      unit: 'score',
      better: 'higher',
      note: 'Visual quality rating on a 1 to 5 scale.',
    },
    commonsensePlausibility: {
      name: 'Commonsense plausibility',
      unit: 'score',
      better: 'higher',
      note: 'Commonsense plausibility rating on a 1 to 5 scale.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);
    const tbl = ts.find(
      (t) =>
        t.length >= 10 &&
        t[0]?.some((c) => /Intention Accuracy/i.test(c.text)) &&
        t[0]?.some((c) => /World-State Maintenance/i.test(c.text)),
    );
    if (!tbl) throw new Error('MindWorldBench Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < tbl.length; i++) {
      const r = tbl[i];
      if (r.length < 6) continue;
      const model = cleanModel(r[0].text);
      if (!model) continue;

      const vq = num(r[2].text);
      const cp = num(r[3].text);
      const ia = num(r[4].text);
      const wsm = num(r[5].text);
      if (ia === undefined) continue;

      const metrics: Record<string, number> = {};
      if (wsm !== undefined) metrics.worldStateMaintenance = wsm;
      if (vq !== undefined) metrics.visualQuality = vq;
      if (cp !== undefined) metrics.commonsensePlausibility = cp;

      const row: LeaderboardRow = { model, score: ia, metrics };
      const pm = r[1].text.replace(/\s+/g, '').match(/^(\d+(?:\.\d+)?)B$/i);
      if (pm) row.params = Number(pm[1]);
      rows.push(row);
    }
    return rows;
  },
};

export default board;
