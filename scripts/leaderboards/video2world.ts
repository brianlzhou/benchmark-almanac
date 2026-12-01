// Video2World (Aether Labs): evaluates coding agents reconstructing interactive 3D worlds from video across 222 instances / 39 families.
// Reads the official published JSON snapshot (V2WScore 0 to 100, F/G/D score components, success/progress/build metrics).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://aetherlabsai.github.io/Video2World/leaderboard/';
const FEED = 'https://aetherlabsai.github.io/Video2World/leaderboard/data/leaderboard.json';

interface V2WModel {
  name: string;
  model_id?: string;
  run_label?: string;
  validated?: number;
  metrics?: {
    score?: number;
    success?: number;
    progress?: number;
    scene_cd?: number;
    shape_cd?: number;
    size_err?: number;
    terminal_trans?: number;
    terminal_rot?: number;
    fixed_success?: number;
    fixed_progress?: number;
    fixed_ape?: number;
    build?: number;
  };
  score_components?: { F?: number; G?: number; D?: number };
  configuration?: { agent_harness?: string };
  source?: { date?: string };
}

interface Payload {
  snapshot_date?: string;
  models: V2WModel[];
}

const board: Leaderboard = {
  benchmark: 'video2world',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub Pages JSON snapshot; the Video2World repository is Apache-2.0.',
  harnesses: 'system',
  parts: {
    F: { name: 'Fidelity component (F)', group: 'Component', unit: 'score' },
    G: { name: 'Geometry component (G)', group: 'Component', unit: 'score' },
    D: { name: 'Dynamics component (D)', group: 'Component', unit: 'score' },
  },
  stats: {
    success: { name: 'Success rate', unit: '%', better: 'higher' },
    progress: { name: 'Mean progress', unit: 'score', better: 'higher' },
    build: { name: 'Build rate', unit: '%', better: 'higher' },
    sceneCd: { name: 'Scene Chamfer distance', unit: 'score', better: 'lower', note: 'In centimeters.' },
    shapeCd: { name: 'Shape Chamfer distance', unit: 'score', better: 'lower', note: 'In centimeters.' },
    sizeErr: { name: 'Size error', unit: 'score', better: 'lower', note: 'In centimeters.' },
    fixedSuccess: { name: 'Fixed-action success rate', unit: '%', better: 'higher' },
    fixedProgress: { name: 'Fixed-action progress', unit: 'score', better: 'higher' },
    validated: { name: 'Validated instances', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    if (!Array.isArray(data.models) || data.models.length < 5) throw new Error('Video2World models missing');
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      const score = m.metrics?.score;
      if (!m.name || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const add = (k: string, v: number | undefined, dp = 4) => {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[k] = Number(v.toFixed(dp));
      };
      add('F', m.score_components?.F);
      add('G', m.score_components?.G);
      add('D', m.score_components?.D);
      add('success', m.metrics?.success, 2);
      add('progress', m.metrics?.progress);
      add('build', m.metrics?.build, 2);
      add('sceneCd', m.metrics?.scene_cd, 3);
      add('shapeCd', m.metrics?.shape_cd, 3);
      add('sizeErr', m.metrics?.size_err, 3);
      add('fixedSuccess', m.metrics?.fixed_success, 2);
      add('fixedProgress', m.metrics?.fixed_progress);
      add('validated', m.validated, 0);
      rows.push({
        model: m.name,
        score: Number(score.toFixed(2)),
        harness: m.configuration?.agent_harness || undefined,
        date: (m.source?.date || data.snapshot_date)?.slice(0, 10),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`Video2World: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
