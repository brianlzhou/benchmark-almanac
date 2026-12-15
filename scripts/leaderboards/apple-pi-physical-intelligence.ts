// Apple-Pi evaluates video and unified generation models on 400 classical mechanics reasoning tasks.
// Reads official_results.json from the live Hugging Face Space and scales 0-to-1 averages to percent.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/yaorunmao/apple-pi-leaderboard';
const FEED = `${SPACE}/raw/main/data/results/official_results.json`;

interface Entry {
  model: string;
  type?: string;
  access?: string;
  avg: number;
  tracks?: Record<string, number>;
  pillars?: Record<string, number>;
  sources?: Record<string, number>;
  status?: string;
  official?: boolean;
}

const board: Leaderboard = {
  benchmark: 'apple-pi-physical-intelligence',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space results file, permitted for automated reading under Hugging Face robots.txt.',
  verified: 'official evaluation by the Apple-Pi authors',
  parts: {
    trackPT: { name: 'Perception (Text)', group: 'Track' },
    trackPG: { name: 'Perception (Generation)', group: 'Track' },
    trackFT: { name: 'Formulation (Text)', group: 'Track' },
    trackFG: { name: 'Formulation (Generation)', group: 'Track' },
    trackDed: { name: 'Deduction', group: 'Track' },
    pillarGrav: { name: 'Gravity', group: 'Physics pillar' },
    pillarMom: { name: 'Momentum', group: 'Physics pillar' },
    pillarN1: { name: 'Newton First Law', group: 'Physics pillar' },
    pillarMulti: { name: 'Multi-law', group: 'Physics pillar' },
    sourceSim: { name: 'Simulated', group: 'Source' },
    sourceReal: { name: 'Real-world', group: 'Source' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Entry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (r.status && r.status !== 'approved') continue;
      if (typeof r.avg !== 'number' || !Number.isFinite(r.avg)) continue;
      const metrics: Record<string, number> = {};
      const add = (key: string, val: number | undefined) => {
        if (typeof val === 'number' && Number.isFinite(val)) metrics[key] = round(val * 100, 1);
      };
      add('trackPT', r.tracks?.['P-T']);
      add('trackPG', r.tracks?.['P-G']);
      add('trackFT', r.tracks?.['F-T']);
      add('trackFG', r.tracks?.['F-G']);
      add('trackDed', r.tracks?.Ded);
      add('pillarGrav', r.pillars?.Grav);
      add('pillarMom', r.pillars?.Mom);
      add('pillarN1', r.pillars?.N1);
      add('pillarMulti', r.pillars?.Multi);
      add('sourceSim', r.sources?.Sim);
      add('sourceReal', r.sources?.Real);
      rows.push({
        model: guardSnapshot(r.model),
        score: round(r.avg * 100, 1),
        open: r.access ? r.access.toLowerCase() === 'open' : undefined,
        verified: typeof r.official === 'boolean' ? r.official : undefined,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`Apple-Pi row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
