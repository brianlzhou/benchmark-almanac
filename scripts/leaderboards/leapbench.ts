import type { Leaderboard, LeaderboardRow } from './types.ts';

interface SplitStats {
  n?: number;
  pass30?: number;
  pass30_lo?: number;
  pass30_hi?: number;
  mean30?: number;
  agn_pass30?: number;
  agn_mean30?: number;
}

interface LeapModel {
  id?: string;
  name?: string;
  family?: string;
  bio?: SplitStats;
  edu?: SplitStats;
}

interface LeapPayload {
  meta?: { n_runs?: number };
  models?: LeapModel[];
}

const round2 = (v: number | undefined): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 100) / 100 : undefined;
const round3 = (v: number | undefined): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : undefined;

function extractJson(html: string): LeapPayload {
  const marker = html.indexOf('"models":[{"id":');
  if (marker < 0) throw new Error('leapbench: embedded JSON models array not found');
  const start = html.lastIndexOf('{"meta":', marker);
  if (start < 0) throw new Error('leapbench: embedded JSON object start not found');
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') {
      inStr = true;
    } else if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) return JSON.parse(html.slice(start, i + 1)) as LeapPayload;
    }
  }
  throw new Error('leapbench: unterminated embedded JSON object');
}

const board: Leaderboard = {
  benchmark: 'leapbench',
  url: 'https://research.pareto.ai/leapbench/',
  feed: 'https://research.pareto.ai/leapbench/',
  terms: 'Public research leaderboard published by Pareto AI on research.pareto.ai/leapbench.',
  parts: {
    bioPass30: { name: 'Biology (45 tasks)', group: 'Domain' },
    eduPass30: { name: 'Education RCTs (10 tasks)', group: 'Domain' },
    bioAgnPass30: { name: 'Biology (domain-agnostic)', group: 'Context' },
    eduAgnPass30: { name: 'Education (domain-agnostic)', group: 'Context' },
  },
  chart: {
    title: 'Scientific context vs. domain-agnostic',
    x: { key: 'bioAgnPass30', label: 'Domain-agnostic beats GP-UCB', unit: '%', better: 'higher' },
    y: { key: 'score', label: 'With biological context beats GP-UCB', unit: '%', better: 'higher' },
    note: 'Share of biology tasks beating GP-UCB at iteration 30 with real scientific context versus anonymized variable labels.',
  },
  stats: {
    bioMean30: {
      name: 'Efficiency vs GP-UCB (Bio)',
      unit: 'score',
      better: 'higher',
      note: 'Mean normalized AUC advantage over GP-UCB across biology tasks at iteration 30.',
    },
    bioAgnMean30: {
      name: 'Domain-agnostic efficiency (Bio)',
      unit: 'score',
      better: 'higher',
      note: 'Mean normalized AUC advantage over GP-UCB when domain labels are removed.',
    },
    contextEffect: {
      name: 'Context gain (pp)',
      unit: '%',
      better: 'higher',
      note: 'Biology beats-baseline rate with scientific context minus domain-agnostic rate.',
    },
    eduMean30: {
      name: 'Efficiency vs GP-UCB (Edu)',
      unit: 'score',
      better: 'higher',
      note: 'Mean normalized AUC advantage over GP-UCB across education validation tasks.',
    },
    tasksScored: {
      name: 'Tasks scored',
      unit: 'count',
      note: 'Total biology and education optimization tasks scored for this model.',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(this.feed);
    if (!res.ok) throw new Error(`leapbench ${res.status}`);
    const payload = extractJson(await res.text());
    const trials = typeof payload.meta?.n_runs === 'number' ? payload.meta.n_runs : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of payload.models ?? []) {
      const bio = m.bio;
      const edu = m.edu;
      const score = round2(bio?.pass30);
      if (!m.name || score === undefined) continue;
      const metrics: Record<string, number> = { bioPass30: score };
      const eduPass30 = round2(edu?.pass30);
      const bioAgnPass30 = round2(bio?.agn_pass30);
      const eduAgnPass30 = round2(edu?.agn_pass30);
      const bioMean30 = round3(bio?.mean30);
      const bioAgnMean30 = round3(bio?.agn_mean30);
      const eduMean30 = round3(edu?.mean30);
      if (eduPass30 !== undefined) metrics.eduPass30 = eduPass30;
      if (bioAgnPass30 !== undefined) {
        metrics.bioAgnPass30 = bioAgnPass30;
        metrics.contextEffect = round2(score - bioAgnPass30)!;
      }
      if (eduAgnPass30 !== undefined) metrics.eduAgnPass30 = eduAgnPass30;
      if (bioMean30 !== undefined) metrics.bioMean30 = bioMean30;
      if (bioAgnMean30 !== undefined) metrics.bioAgnMean30 = bioAgnMean30;
      if (eduMean30 !== undefined) metrics.eduMean30 = eduMean30;
      const tasks = (bio?.n ?? 0) + (edu?.n ?? 0);
      if (tasks > 0) metrics.tasksScored = tasks;
      rows.push({
        model: m.name,
        score,
        low: round2(bio?.pass30_lo),
        high: round2(bio?.pass30_hi),
        trials,
        metrics,
      });
    }
    if (!rows.length) throw new Error('leapbench: no model rows found');
    return rows;
  },
};

export default board;
