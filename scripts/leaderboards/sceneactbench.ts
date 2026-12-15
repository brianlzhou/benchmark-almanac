import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Feinaldo2/SceneActBench';
const FEED = 'https://raw.githubusercontent.com/Feinaldo2/SceneActBench/main/README.md';

export default {
  benchmark: 'sceneactbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SceneActBench repository README (arXiv:2607.22393).',
  headline: 'Overall average accuracy (%) across five 3D scene-action tasks (Layout, Camera, Articulated, Reconstruction, Dynamic) from the official SceneActBench README.',
  parts: {
    layout: 'Layout',
    camera: 'Camera',
    articulated: 'Articulated',
    reconstruction: 'Reconstruction',
    dynamic: 'Dynamic',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /Configuration/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Layout$/i.test(cleanCell(g[0]?.[2] ?? '')) && /Overall/i.test(cleanCell(g[0]?.[7] ?? '')),
    );
    if (!t) throw new Error('sceneactbench: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[1] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[7]);
      if (score === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.*?)\s+(High|Medium|Low|Reason|Thinking|No-Think)\s*$/i);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2].toLowerCase();
      }
      const metrics: Record<string, number> = {};
      const la = firstNum(r[2]); if (la !== undefined) metrics.layout = la;
      const ca = firstNum(r[3]); if (ca !== undefined) metrics.camera = ca;
      const ar = firstNum(r[4]); if (ar !== undefined) metrics.articulated = ar;
      const re = firstNum(r[5]); if (re !== undefined) metrics.reconstruction = re;
      const dy = firstNum(r[6]); if (dy !== undefined) metrics.dynamic = dy;
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score, metrics });
    }
    if (rows.length < 8) throw new Error(`sceneactbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
