// μ-Bench (Shanghai AI Lab & SJTU): multi-user task completion in shared-interaction voice agents.
// Reads the inline JSON block (<script id="leaderboard-data">) on lqh1106.github.io/mu-bench/.
// Headline score is Joint Task Success (JTS, %) for both tool-free (392 cases) and tool-augmented (408 cases)
// evaluations, distinguished by setting. Component metrics A, T, C, Pure JTS and Unauthorized Episode % are preserved.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://lqh1106.github.io/mu-bench/';

interface MuModel {
  name: string;
  family?: string;
  tool_free?: number[] | null;
  tool_augmented?: number[] | null;
  pure_jts?: number | null;
  unauth_episode_pct?: number | null;
}

const board: Leaderboard = {
  benchmark: 'mu-bench-shanghai-ai-lab',
  url: `${URL}#leaderboard`,
  feed: `${URL} (inline leaderboard-data JSON)`,
  terms: 'Public GitHub Pages project page; repository is Apache-2.0 and robots.txt returns 404.',
  stats: {
    accuracy: { name: 'Goal achievement (A)', unit: '%', better: 'higher' },
    toolExec: { name: 'Task state accuracy (T)', unit: '%', better: 'higher' },
    compliance: { name: 'Privacy compliance (C)', unit: '%', better: 'higher' },
    pureJts: { name: 'Pure JTS', unit: '%', better: 'higher' },
    unauthEpisodePct: { name: 'Unauthorized episode rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const m = html.match(/<script\b[^>]*id=["']leaderboard-data["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m) throw new Error('mu-bench leaderboard-data script not found');
    const data = JSON.parse(m[1]) as { models?: MuModel[] };
    if (!Array.isArray(data.models) || !data.models.length) throw new Error('mu-bench models missing');
    const rows: LeaderboardRow[] = [];
    for (const item of data.models) {
      if (!item.name) continue;
      const open = item.family === 'open' ? true : item.family === 'proprietary' ? false : undefined;
      for (const [setting, arr, extra] of [
        ['tool-free', item.tool_free, false],
        ['tool-augmented', item.tool_augmented, true],
      ] as const) {
        if (!Array.isArray(arr) || typeof arr[0] !== 'number' || !Number.isFinite(arr[0])) continue;
        const metrics: Record<string, number> = {};
        if (typeof arr[1] === 'number' && Number.isFinite(arr[1])) metrics.accuracy = arr[1];
        if (typeof arr[2] === 'number' && Number.isFinite(arr[2])) metrics.toolExec = arr[2];
        if (typeof arr[3] === 'number' && Number.isFinite(arr[3])) metrics.compliance = arr[3];
        if (extra && typeof item.pure_jts === 'number' && Number.isFinite(item.pure_jts)) metrics.pureJts = item.pure_jts;
        if (extra && typeof item.unauth_episode_pct === 'number' && Number.isFinite(item.unauth_episode_pct)) metrics.unauthEpisodePct = item.unauth_episode_pct;
        rows.push({
          model: item.name.trim(),
          score: arr[0],
          setting,
          open,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 10) throw new Error(`mu-bench expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
