// MDI-Benchmark: official Level 1 and Level 2 leaderboard tables on MDI-Benchmark.github.io/#leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://MDI-Benchmark.github.io/#leaderboard';
const FEED = 'https://MDI-Benchmark.github.io/';

const board: Leaderboard = {
  benchmark: 'mdi-benchmark',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the MDI-Benchmark authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of Level 1 and Level 2 average accuracies on the testmini subset.',
  aliases: {
    'Phi3-Vision-4.2B': 'phi-3-vision-128k-instruct',
    'LLaVA-NeXT-7B': 'llava-v1-6-vicuna-7b',
    'mPLUG-Owl2-7B': 'mplug-owl2-llama2-7b',
    'MiniCPM-LLaMA3-V 2.5': 'minicpm-llama3-v-2-5',
  },
  parts: {
    level1: { name: 'Level 1', group: 'Difficulty' },
    level2: { name: 'Level 2', group: 'Difficulty' },
    architecture: { name: 'Architecture', group: 'Domain' },
    education: { name: 'Education', group: 'Domain' },
    housing: { name: 'Housing', group: 'Domain' },
    society: { name: 'Society', group: 'Domain' },
    sports: { name: 'Sports', group: 'Domain' },
    transportation: { name: 'Transportation', group: 'Domain' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const ts = tables(html);
    if (ts.length < 2) throw new Error(`MDI-Benchmark: expected 2 tables, found ${ts.length}`);

    const domKeys = ['architecture', 'education', 'housing', 'society', 'sports', 'transportation'] as const;
    const l2Map = new Map<string, { avg: number; doms: number[] }>();
    for (const r of ts[1].slice(1)) {
      if (r.length < 11) continue;
      const m = cleanModel(r[1].text);
      const avg = num(r[4].text);
      if (!m || avg === undefined) continue;
      const doms = domKeys.map((_, i) => num(r[5 + i]?.text) ?? NaN);
      l2Map.set(m, { avg, doms });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of ts[0].slice(1)) {
      if (r.length < 11) continue;
      const m = cleanModel(r[1].text);
      const l1 = num(r[4].text);
      const l2Entry = l2Map.get(m);
      if (!m || l1 === undefined || !l2Entry) continue;
      const metrics: Record<string, number> = { level1: l1, level2: l2Entry.avg };
      for (let i = 0; i < domKeys.length; i++) {
        const v1 = num(r[5 + i]?.text);
        const v2 = l2Entry.doms[i];
        if (v1 !== undefined && Number.isFinite(v2)) {
          metrics[domKeys[i]] = round((v1 + v2) / 2);
        }
      }
      rows.push({
        model: guardSnapshot(m),
        score: round((l1 + l2Entry.avg) / 2),
        metrics,
      });
    }
    if (!rows.length) throw new Error('MDI-Benchmark: no valid rows');
    return rows;
  },
};

export default board;
