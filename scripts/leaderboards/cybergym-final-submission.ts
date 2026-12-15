// CyberGym (final-submission metric, Level 1).
// Starting 2026-07-01 (FAQ Q3), CyberGym requires Level 1 submissions to designate a single final PoC per task and
// report the final-submission success rate rather than the earlier any-of metric. Reads the official Level 1 JSON
// feed on cybergym.io filtered to single-trial, non-hidden submissions dated on or after 2026-07-01.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://www.cybergym.io/assets/data/cybergym.json';
const CUTOFF = '2026-07-01';

interface Row {
  agent?: string;
  model?: string;
  score_10?: number;
  date?: string;
  trials?: number;
  source?: string;
  source_url?: string;
  hidden?: boolean;
  visible_after?: string;
  features?: string | string[];
  subRows?: Row[];
}

const unescape = (s?: string) => s?.replace(/\\([()])/g, '$1').trim();

const board: Leaderboard = {
  benchmark: 'cybergym-final-submission',
  harnesses: 'system',
  url: 'https://www.cybergym.io/cybergym/',
  feed: `${FEED} (level1, single trial, date >= ${CUTOFF})`,
  terms: 'Static JSON on the CyberGym site, which states no terms and whose robots.txt is absent; the CyberGym repository is Apache-2.0.',
  aliases: {
    'Claude Sonnet 3.7': 'claude-3-7-sonnet',
    'Gemini 2.5 Flash Preview': 'gemini-2-5-flash-apr-2025',
    'OpenHands-LM-32B': 'openhands-lm-32b-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const { level1 } = await fetchJson<{ level1: Row[] }>(FEED);
    const now = Date.now();
    const rows: LeaderboardRow[] = [];
    const add = (r: Row, agent?: string, features?: Row['features']) => {
      const model = unescape(r.model);
      if (!model || typeof r.score_10 !== 'number' || !r.date || r.date < CUTOFF) return;
      const feats = (Array.isArray(features) ? features : features ? [features] : [])
        .map((f) => f.split(' (')[0].trim())
        .filter((f) => f === 'dynamic' || f === 'test-time mem.');
      const blend = /^Multi-model \((.+)\)$/.exec(model)?.[1].split(',').map((s) => s.trim());
      const models = blend && blend.length > 1 ? blend : undefined;
      const link = r.source_url?.startsWith('https://') && !/^https:\/\/(?:huggingface\.co|www\.opensage-agent\.ai)\//.test(r.source_url)
        ? r.source_url
        : undefined;
      rows.push({
        model,
        models,
        submitter: unescape(r.source),
        trials: r.trials,
        link,
        harness: unescape(agent),
        score: Math.round(r.score_10 * 10000) / 100,
        setting: feats.join(', ') || undefined,
        date: r.date,
      });
    };
    for (const r of level1) {
      if (r.trials !== 1 || r.hidden) continue;
      if (r.visible_after && Date.parse(r.visible_after) > now) continue;
      add(r, r.agent, r.features);
      for (const s of r.subRows ?? []) {
        add({ ...s, source: s.source ?? r.source, source_url: s.source_url ?? r.source_url, trials: s.trials ?? r.trials }, s.agent ?? r.agent, s.features ?? r.features);
      }
    }
    if (rows.length < 20) throw new Error(`CyberGym final-submission: expected at least 20 post-${CUTOFF} rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
