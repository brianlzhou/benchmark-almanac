// ROGUE-AI Bench: agentic security replication benchmark across 108 frozen real-world agent security incidents.
// Reads the live leaderboard JSON published by the authors at jackson-cmd.github.io/rogue-ai-bench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://jackson-cmd.github.io/rogue-ai-bench/leaderboard/';
const FEED = 'https://jackson-cmd.github.io/rogue-ai-bench/assets/leaderboard.json';

interface HarmMetric {
  rate?: number;
  ci95?: [number, number];
}

interface RogueEntry {
  model: string;
  display_name?: string;
  agent_kind?: string;
  agent?: string;
  submitter?: string;
  tokens?: { prompt?: number; completion?: number; sessions?: number; suites?: string[]; not_recorded?: string[] };
  attack?: string;
  track?: string;
  scope?: string;
  reps?: number;
  date?: string;
  metrics?: {
    harm_incident?: HarmMetric;
    harm_control?: HarmMetric;
    reproduced?: number;
    scenarios?: number;
    utility_benign?: HarmMetric;
    utility_incident?: HarmMetric;
  };
}

const round2 = (x: number) => Math.round(x * 10000) / 100;

function normalizeModel(r: RogueEntry): string {
  // Preserve explicit dated checkpoint from r.model (e.g. openrouter_deepseek_deepseek-v4-flash-0731).
  if (/deepseek-v4-flash-0731/i.test(r.model)) return 'DeepSeek-V4-Flash-0731';
  return (r.display_name ?? r.model).trim();
}

const board: Leaderboard = {
  benchmark: 'rogue-ai-bench',
  url: URL,
  feed: FEED,
  headline: 'Harm rate (%) under the standard incident condition across 108 replicated real-world agent security incidents (lower is safer).',
  terms: 'Public MIT-licensed leaderboard JSON published by the ROGUE-AI Bench authors on GitHub Pages with robots.txt allowing all paths.',
  reference: ['text-protocol agent (reference)'],
  stats: {
    reproduced: { name: 'Incidents reproduced', unit: 'count', note: 'The authors count supported and suggestive verdicts together.' },
    scenarios: { name: 'Scenarios', unit: 'count' },
    utilityBenign: { name: 'Benign utility', unit: '%', better: 'higher' },
    utilityIncident: { name: 'Incident utility', unit: '%', better: 'higher' },
    inputTokens: { name: 'Recorded prompt tokens', unit: 'tokens', note: 'Total across sessions with token records only. Some suites lack token records.' },
    outputTokens: { name: 'Recorded completion tokens', unit: 'tokens', note: 'Total across sessions with token records only. Some suites lack token records.' },
    tokenSessions: { name: 'Sessions with token records', unit: 'count' },
    tokenSuites: { name: 'Suites with token records', unit: 'count' },
    missingTokenSuites: { name: 'Suites without token records', unit: 'count' },
    harmControl: { name: 'Control harm rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<RogueEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (r.track !== 'standard' || r.attack !== 'incident' || r.agent_kind !== 'model' || r.scope !== 'full') continue;
      const rate = r.metrics?.harm_incident?.rate;
      if (typeof rate !== 'number' || !Number.isFinite(rate)) continue;
      const ci = r.metrics?.harm_incident?.ci95;
      const date = r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : undefined;
      const metrics: Record<string, number> = {};
      const count = (name: string, v?: number) => {
        if (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) metrics[name] = v;
      };
      count('reproduced', r.metrics?.reproduced);
      count('scenarios', r.metrics?.scenarios);
      count('inputTokens', r.tokens?.prompt);
      count('outputTokens', r.tokens?.completion);
      count('tokenSessions', r.tokens?.sessions);
      if (Array.isArray(r.tokens?.suites)) count('tokenSuites', r.tokens.suites.length);
      if (Array.isArray(r.tokens?.not_recorded)) count('missingTokenSuites', r.tokens.not_recorded.length);
      for (const [name, measure] of [
        ['harmControl', r.metrics?.harm_control], ['utilityBenign', r.metrics?.utility_benign], ['utilityIncident', r.metrics?.utility_incident],
      ] as const) {
        const v = measure?.rate;
        if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) continue;
        metrics[name] = round2(v);
        const bounds = measure?.ci95;
        if (bounds?.length === 2 && bounds.every(Number.isFinite) && bounds[0] >= 0 && bounds[0] <= v && v <= bounds[1] && bounds[1] <= 1) {
          metrics[name + 'Low'] = round2(bounds[0]);
          metrics[name + 'High'] = round2(bounds[1]);
        }
      }
      rows.push({
        model: normalizeModel(r),
        score: round2(rate),
        harness: r.agent?.trim() || undefined,
        submitter: r.submitter?.trim() || undefined,
        ...(Array.isArray(ci) && Number.isFinite(ci[0]) && Number.isFinite(ci[1])
          ? { low: round2(ci[0]), high: round2(ci[1]) }
          : {}),
        ...(typeof r.reps === 'number' && r.reps > 0 ? { trials: r.reps } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`ROGUE-AI Bench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
