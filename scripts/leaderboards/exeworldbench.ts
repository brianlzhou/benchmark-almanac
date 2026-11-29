// ExeWorldBench (USTC), read from the official project page script (app.js).
// Reports all four task suites (T1 Mechanism, T2 Composition, T3-1 and T3-2) under both default constrained repair
// and raw no-repair settings, keeping Visual Structure, Mechanical Motion / ECM, Executability and Goal Satisfaction.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://helen1p.github.io/ExeWorldBench/';
const FEED = 'https://helen1p.github.io/ExeWorldBench/app.js';

function parseNames(js: string): string[] {
  const m = js.match(/const\s+names\s*=\s*(\[[^\]]+\])/);
  if (!m) throw new Error('ExeWorldBench names array missing');
  const json = m[1].replace(/'/g, '"');
  return JSON.parse(json) as string[];
}

function parseData(js: string): number[][][] {
  const m = js.match(/const\s+data\s*=\s*(\[[\s\S]*?\]\s*\]\s*\])/);
  if (!m) throw new Error('ExeWorldBench data array missing');
  // Normalize leading-decimal numbers like .30 -> 0.30 for strict JSON parsing.
  const json = m[1].replace(/(^|[,[\s])\.(\d)/g, '$10.$2');
  return JSON.parse(json) as number[][][];
}

function parseModelAndHarness(raw: string): { model: string; harness?: string } {
  const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (m) return { model: m[1].trim(), harness: m[2].trim() };
  return { model: raw.trim() };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

const board: Leaderboard = {
  benchmark: 'exeworldbench',
  url: SITE,
  feed: FEED,
  harnesses: 'system',
  headline: 'Mean Visual Structure score across the four task suites.',
  terms: 'Public ExeWorldBench project page results. The almanac credits and links helen1p.github.io/ExeWorldBench/.',
  parts: {
    t1Visual: { name: 'T1 Visual structure', group: 'Visual structure' },
    t2Visual: { name: 'T2 Visual structure', group: 'Visual structure' },
    t31Visual: { name: 'T3-1 Visual structure', group: 'Visual structure' },
    t32Visual: { name: 'T3-2 Visual structure', group: 'Visual structure' },
    t1Motion: { name: 'T1 Mechanical motion', group: 'Dynamics and ECM' },
    t2Ecm: { name: 'T2 ECM', group: 'Dynamics and ECM' },
    t31Ecm: { name: 'T3-1 ECM', group: 'Dynamics and ECM' },
    t32Ecm: { name: 'T3-2 ECM', group: 'Dynamics and ECM' },
  },
  stats: {
    t1Exec: { name: 'T1 Executability', unit: '%', better: 'higher' },
    t2Exec: { name: 'T2 Executability', unit: '%', better: 'higher' },
    t31Exec: { name: 'T3-1 Executability', unit: '%', better: 'higher' },
    t32Exec: { name: 'T3-2 Executability', unit: '%', better: 'higher' },
    t32Goal: { name: 'T3-2 Goal satisfaction', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const names = parseNames(js);
    const data = parseData(js);
    if (data.length !== 4 || !names.length) throw new Error('ExeWorldBench task matrix schema changed');

    const rows: LeaderboardRow[] = [];
    for (const [rIdx, setting] of [[1, 'After constrained repair'], [0, 'Before repair']] as const) {
      for (let i = 0; i < names.length; i++) {
        const t1 = data[0][i];
        const t2 = data[1][i];
        const t31 = data[2][i];
        const t32 = data[3][i];
        if (!t1 || !t2 || !t31 || !t32) continue;
        const { model, harness } = parseModelAndHarness(names[i]);
        const t1Exec = t1[0 + rIdx], t1Visual = t1[2 + rIdx], t1Motion = t1[4 + rIdx];
        const t2Exec = t2[0 + rIdx], t2Visual = t2[2 + rIdx], t2Ecm = t2[4 + rIdx];
        const t31Exec = t31[0 + rIdx], t31Visual = t31[2 + rIdx], t31Ecm = t31[4 + rIdx];
        const t32Exec = t32[0 + rIdx], t32Visual = t32[2 + rIdx], t32Ecm = t32[4 + rIdx], t32Goal = t32[6 + rIdx];
        // Headline score is mean Visual Structure (0 to 10) across all four task suites.
        const score = r2((t1Visual + t2Visual + t31Visual + t32Visual) / 4);
        rows.push({
          model,
          setting,
          ...(harness ? { harness } : {}),
          score,
          metrics: {
            t1Visual, t2Visual, t31Visual, t32Visual,
            t1Motion, t2Ecm, t31Ecm, t32Ecm,
            t1Exec, t2Exec, t31Exec, t32Exec,
            t32Goal,
          },
        });
      }
    }
    if (!rows.length) throw new Error('ExeWorldBench parsed 0 rows');
    return rows;
  },
};

export default board;
