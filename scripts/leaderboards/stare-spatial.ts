import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2506.04633';

const board: Leaderboard = {
  benchmark: 'stare-spatial',
  url: 'https://arxiv.org/abs/2506.04633',
  feed: FEED,
  static: 'paper',
  terms: 'Main evaluation table published in the STARE paper on arXiv (2506.04633).',
  headline: 'Overall accuracy across all six spatial reasoning tasks in STARE (Table 1), with per-task scores reported both without and with visual simulation.',
  notModels: /^(Random|Accuracy|Response Time|Human)/i,
  aliases: {
    'Gemini-2.0 Flash Think': 'gemini-2-0-flash-thinking-jan-2025',
  },
  parts: {
    trans2d: { name: '2D Transformations', group: 'Without visual simulation' },
    trans3d: { name: '3D Transformations', group: 'Without visual simulation' },
    cubeNet: { name: 'Cube Net', group: 'Without visual simulation' },
    tangram: { name: 'Tangram', group: 'Without visual simulation' },
    temporal: { name: 'Temporal', group: 'Without visual simulation' },
    perspective: { name: 'Perspective', group: 'Without visual simulation' },
    trans2dVSim: { name: '2D Transformations (VSim)', group: 'With visual simulation' },
    trans3dVSim: { name: '3D Transformations (VSim)', group: 'With visual simulation' },
    cubeNetVSim: { name: 'Cube Net (VSim)', group: 'With visual simulation' },
    tangramVSim: { name: 'Tangram (VSim)', group: 'With visual simulation' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);
    const main = ts.find(
      (t) =>
        t.length >= 12 &&
        t[0]?.some((c) => /2D Trans/i.test(c.text)) &&
        t[0]?.some((c) => /Overall/i.test(c.text)),
    );
    if (!main) throw new Error('STARE main table not found');

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;
    for (const r of main) {
      const model = r[0]?.text.trim() ?? '';
      if (/^Closed-source/i.test(model)) { isOpen = false; continue; }
      if (/^Open-source/i.test(model)) { isOpen = true; continue; }
      if (r.length < 12) continue;
      if (!model || /^(Model|Human|Random|Accuracy|Response Time|Δ)/i.test(model)) continue;

      const score = num(r[11].text);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['trans2d', 1],
        ['trans2dVSim', 2],
        ['trans3d', 3],
        ['trans3dVSim', 4],
        ['cubeNet', 5],
        ['cubeNetVSim', 6],
        ['tangram', 7],
        ['tangramVSim', 8],
        ['temporal', 9],
        ['perspective', 10],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx].text);
        if (v !== undefined) metrics[k] = v;
      }

      const row: LeaderboardRow = { model, score, metrics };
      if (isOpen !== undefined) row.open = isOpen;
      rows.push(row);
    }
    return rows;
  },
};

export default board;
