// Cekura publishes a row per suite plus the pooled row. Pass³ counts cases,
// and the other rates count calls. generatedAt dates the export, not the calls.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';

type Track = 'agent' | 'real';
type SpeechResult = {
  model: string; suite: string; scenarios: number; runs: number;
  passAll: { overall: number }; overallPass: number; taskPass: number;
  latencyP50Ms?: number; latencyP90Ms?: number; latencyP95Ms?: number;
  costPublished?: boolean; costPerCallUsd?: number; costPerMinuteUsd?: number;
  intervals?: { overall?: { passAll?: number[] } };
  families?: Record<string, number>; elo?: number;
};
type SpeechData = {
  generatedAt?: string; repeats?: number;
  models: { id: string; name: string; setting?: string; baseline?: boolean }[];
  results: SpeechResult[];
};

export function speechLabels(track: Track): Pick<Leaderboard, 'terms' | 'headline' | 'stats' | 'chart'> {
  const agent = track === 'agent';
  return {
    terms: 'Cekura Bench (2026) publishes results under CC BY 4.0. The almanac converts counts to percentages. https://benchmarks.cekura.ai/about · https://creativecommons.org/licenses/by/4.0/',
    headline: agent
      ? 'Pass³ is the percentage of 82 scenarios that passed on all three calls.'
      : 'The almanac shows Pass³ across 70 scenarios. Cekura orders its speech models by Elo. The export also contains voice platforms.',
    ...(agent ? {chart: {
      title: 'Reliability vs. response time',
      x: { key: 'latency', label: 'Median response time', unit: 's', better: 'lower' as const },
      y: { key: 'score', label: 'Reliability (Pass³)', unit: '%', better: 'higher' as const },
    }} : {}),
    stats: {
      ...(agent ? { latency: { name: 'Median response time', unit: 'seconds', better: 'lower' as const,
        note: 'Time from the end of caller speech to the start of the reply.' } } : {}),
      passAt1: { name: agent ? 'Success rate' : 'Pass rate', unit: '%', better: 'higher',
        note: agent ? 'Calls that passed every required check.' : 'Calls that scored at least 80 out of 100.' },
      taskSuccessPercent: { name: agent ? 'Agent responses' : 'Task completion rate', unit: '%', better: 'higher',
        note: agent ? 'Calls where the replies achieved the expected outcome.' : 'Calls where the agent completed the main task.' },
      responseMedianMs: { name: 'Median response time', unit: 'ms', better: 'lower' },
      responseP90Ms: { name: '90th percentile response time', unit: 'ms', better: 'lower' },
      responseP95Ms: { name: '95th percentile response time', unit: 'ms', better: 'lower' },
      costPerMinuteUsd: { name: 'Cost per minute', unit: 'usd', better: 'lower',
        note: 'Cekura uses the published price for one minute of audio. Some services charge additional fees.' },
      ...(!agent ? {
        elo: { name: 'Elo rating', unit: 'elo', better: 'higher' as const },
        HearingPercent: { name: 'Hearing', unit: '%', better: 'higher' as const },
        'Turn TakingPercent': { name: 'Turn taking', unit: '%', better: 'higher' as const },
        'Task HandlingPercent': { name: 'Task handling', unit: '%', better: 'higher' as const },
        SpeakingPercent: { name: 'Speaking', unit: '%', better: 'higher' as const },
      } : {}),
    },
  };
}

export function speechRows(track: Track, d: SpeechData): LeaderboardRow[] {
  const agent = track === 'agent';
  const models = new Map(d.models.map(m => [m.id, m]));
  const seen = new Set<string>();
  const names = new Set<string>();
  const count = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
  if (models.size !== d.models.length || (d.repeats != null && d.repeats !== 3)) throw Error('Unexpected Cekura model or repeat count');
  const rows = d.results.filter(r => r.suite === 'all').map((r): LeaderboardRow => {
    const m = models.get(r.model);
    const all = r.passAll?.overall;
    if (!m?.name?.trim() || !r.model || seen.has(r.model)) throw Error('Unknown or duplicate Cekura model');
    seen.add(r.model);
    const key = JSON.stringify([m.name, m.setting ?? '', !!m.baseline]);
    if (names.has(key)) throw Error('Duplicate Cekura result');
    names.add(key);
    if (r.scenarios !== (agent ? 82 : 70) || r.runs !== 3 * r.scenarios ||
        !count(all, r.scenarios) || !count(r.overallPass, r.runs) || !count(r.taskPass, r.runs) ||
        3 * all > r.overallPass || r.overallPass > 2 * r.scenarios + all)
      throw Error('Invalid Cekura case or call counts');
    const metrics: Record<string, number> = {
      passAt1: 100 * r.overallPass / r.runs,
      taskSuccessPercent: 100 * r.taskPass / r.runs,
    };
    function metric(key: string, value?: number, max = Infinity) {
      if (value == null) return;
      if (!Number.isFinite(value) || value < 0 || value > max) throw Error('Invalid Cekura metric ' + key);
      metrics[key] = value;
    }
    metric('responseMedianMs', r.latencyP50Ms);
    metric('responseP90Ms', r.latencyP90Ms);
    metric('responseP95Ms', r.latencyP95Ms);
    const times = [r.latencyP50Ms, r.latencyP90Ms, r.latencyP95Ms].filter((x): x is number => x != null);
    if (times.some((v, i) => i && times[i - 1] > v)) throw Error('Reversed Cekura latency percentiles');
    if (agent && r.latencyP50Ms != null) metrics.latency = r.latencyP50Ms / 1000;
    if (!agent) {
      if (!Number.isFinite(r.elo)) throw Error('Missing Cekura Elo');
      metrics.elo = r.elo!;
      for (const [k, v] of Object.entries(r.families ?? {})) metric(k + 'Percent', v, 100);
    }
    const row: LeaderboardRow = {
      model: m.name, score: 100 * all / r.scenarios, metrics,
      setting: [m.setting, m.baseline ? 'reference baseline' : null].filter(Boolean).join('; '),
    };
    // The call price and minute price have separate coverage. Neither implies the other.
    if (r.costPublished === true && r.costPerCallUsd != null) {
      if (!Number.isFinite(r.costPerCallUsd) || r.costPerCallUsd < 0) throw Error('Invalid Cekura call price');
      row.cost = r.costPerCallUsd;
    }
    metric('costPerMinuteUsd', r.costPerMinuteUsd);
    const interval = agent && r.intervals?.overall?.passAll;
    if (agent && interval != null) {
      if (!Array.isArray(interval)) throw Error('Invalid Cekura Pass³ interval');
      const [lo, hi] = interval;
      if (interval.length !== 2 || !Number.isFinite(lo) || !Number.isFinite(hi) ||
          lo < 0 || hi > 1 || lo > all / r.scenarios || hi < all / r.scenarios)
        throw Error('Invalid Cekura Pass³ interval');
      row.low = 100 * lo;
      row.high = 100 * hi;
    }
    return row;
  });
  if (!rows.length) throw Error('Missing pooled Cekura results');
  return rows;
}
