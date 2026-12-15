// VideoScience-Bench: scientific video generation benchmark across 200 composite physics and chemistry prompts.
// Reads the live human evaluation ratings.json from the official lmgame/videoscience-bench Hugging Face Space
// and computes the exact 5-dimension mean score (1-4 scale) displayed in streamlit_app.py.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/lmgame/videoscience-bench';
const FEED = 'https://huggingface.co/spaces/lmgame/videoscience-bench/raw/main/ratings.json';

const DIMS = [
  ['prompt_consistency', 'pcs', 'Prompt Consistency'],
  ['expected_phenomenon', 'pcg', 'Phenomenon Congruency'],
  ['dynamism', 'cdn', 'Correct Dynamism'],
  ['immutability', 'imb', 'Immutability'],
  ['coherence', 'stc', 'Spatio-Temporal Coherence'],
] as const;

const MODEL_NAMES: Record<string, string> = {
  'hailuo2.3': 'Hailuo 2.3',
  'klingv2.5': 'Kling 2.5 Turbo',
  'ray-2': 'Ray 2',
  'seed-dance': 'Seedance 1.0 Pro',
  'sora-2': 'Sora 2',
  veo3: 'Veo 3',
  'wan2.5': 'Wan 2.5 T2V Preview',
};

type RatingsFile = Record<string, Record<string, Record<string, (number | null)[]>>>;

const board: Leaderboard = {
  benchmark: 'videoscience-bench',
  url: URL,
  feed: FEED,
  headline: 'Mean human rating across all five VideoScience-Bench dimensions on a 1 to 4 scale.',
  terms: 'Public human evaluation ratings JSON hosted in the official lmgame/videoscience-bench Hugging Face Space.',
  aliases: {
    'Kling 2.5 Turbo': 'kling-2-5-turbo',
    'Seedance 1.0 Pro': 'seedance-v1-pro',
    'Ray 2': 'ray2',
    'Wan 2.5 T2V Preview': 'wan2-5-t2v-preview',
  },
  parts: Object.fromEntries(DIMS.map(([, key, name]) => [key, { name, group: 'Dimension', unit: 'score' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchJson<RatingsFile>(FEED);
    const acc = new Map<string, Record<string, number[]>>();
    for (const ex of Object.values(raw)) {
      if (!ex || typeof ex !== 'object') continue;
      for (const [dim] of DIMS) {
        const byModel = ex[dim];
        if (!byModel || typeof byModel !== 'object') continue;
        for (const [m, vals] of Object.entries(byModel)) {
          if (!Array.isArray(vals)) continue;
          let rec = acc.get(m);
          if (!rec) {
            rec = {};
            acc.set(m, rec);
          }
          const arr = (rec[dim] ??= []);
          for (const v of vals) {
            if (typeof v === 'number' && Number.isFinite(v)) arr.push(v);
          }
        }
      }
    }
    const round2 = (x: number) => Math.round(x * 100) / 100;
    const rows: LeaderboardRow[] = [];
    for (const [key, rec] of acc) {
      if (DIMS.some(([dim]) => !rec[dim]?.length)) continue;
      const metrics: Record<string, number> = {};
      const dimMeans: number[] = [];
      for (const [dim, partKey] of DIMS) {
        const mean = round2(rec[dim].reduce((a, b) => a + b, 0) / rec[dim].length);
        metrics[partKey] = mean;
        dimMeans.push(mean);
      }
      const overall = round2(dimMeans.reduce((a, b) => a + b, 0) / dimMeans.length);
      rows.push({
        model: MODEL_NAMES[key] ?? key,
        score: overall,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`VideoScience-Bench returned too few models: ${rows.length}`);
    return rows;
  },
};

export default board;
