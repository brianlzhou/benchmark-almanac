// Design System Bench tests whether coding agents reuse a repository's design-system components across 20 UI
// tickets from 6 open-source repositories. Reads the embedded JSON export from the public 21st.dev benchmark page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://21st.dev/benchmarks/design-system';

interface ModelEntry {
  id: string;
  name: string;
  open: boolean;
  agent: string;
  effort?: string;
  builtParts: number;
  ci?: number;
  exact?: number;
  handBuilt?: number;
  sameSystem?: number;
  scope?: number;
  cost?: number;
  minutes?: number;
  byRepo?: Record<string, number>;
}

interface Payload {
  generated?: string;
  models: ModelEntry[];
}

function extractEmbeddedJson(chunk: string): Payload {
  const marker = 'research/benchmarks-page/export.py';
  const anchor = chunk.indexOf(marker);
  if (anchor < 0) throw new Error('Missing Design System Bench JSON export marker');
  const callIdx = chunk.lastIndexOf('JSON.parse(', anchor);
  if (callIdx < 0) throw new Error('Missing JSON.parse wrapper in Design System Bench chunk');
  const quote = chunk[callIdx + 11];
  if (quote !== "'" && quote !== '"') throw new Error('Unexpected quote around Design System Bench JSON');
  let i = callIdx + 12;
  let out = '';
  while (i < chunk.length) {
    const ch = chunk[i];
    if (ch === '\\') {
      const next = chunk[i + 1];
      if (next === quote || next === '\\') {
        out += next;
      } else if (next === 'n') {
        out += '\n';
      } else if (next === 'r') {
        out += '\r';
      } else if (next === 't') {
        out += '\t';
      } else {
        out += '\\' + next;
      }
      i += 2;
      continue;
    }
    if (ch === quote) break;
    out += ch;
    i++;
  }
  return JSON.parse(out) as Payload;
}

const REPO_KEYS: [string, string][] = [
  ['Cal.diy', 'calDiy'],
  ['Supabase', 'supabase'],
  ['PostHog', 'posthog'],
  ['Trigger.dev', 'triggerDev'],
  ['Polar', 'polar'],
  ['Plane', 'plane'],
];

const board: Leaderboard = {
  benchmark: 'design-system-bench',
  url: URL,
  feed: URL,
  terms: '21st publishes Design System Bench publicly and robots.txt allows /benchmarks/design-system for search and AI input.',
  aliases: {
    'Fable 5.2': 'claude-fable-5-2',
    'Opus 5.5': 'claude-opus-5-5',
    'Sonnet 5.5': 'claude-sonnet-5-5',
  },
  parts: Object.fromEntries(REPO_KEYS.map(([label, key]) => [key, { name: label, group: 'Repository' }])),
  stats: {
    exact: { name: 'Exact component match', unit: '%', better: 'higher' },
    handBuilt: { name: 'Hand-built share', unit: '%', better: 'lower' },
    sameSystem: { name: 'Design-system share', unit: '%', better: 'higher' },
    scope: { name: 'Checklist scope built', unit: '%', better: 'higher' },
    minutes: { name: 'Minutes per task', unit: 'minutes', better: 'lower' },
  },
  chart: {
    title: 'Reuse on built parts versus cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Reuse on built parts', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const chunkPath = html.match(/\/_next\/static\/chunks\/app\/(?:\([^/]+\)\/)?benchmarks\/design-system\/page-[^"\\]+\.js/)?.[0];
    if (!chunkPath) throw new Error('Missing Design System Bench page chunk URL');
    const chunk = await fetchText(new globalThis.URL(chunkPath, URL).href);
    const data = extractEmbeddedJson(chunk);
    if (!Array.isArray(data.models) || data.models.length < 10) {
      throw new Error('Incomplete Design System Bench model list');
    }
    const date = data.generated?.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];

    const rows: LeaderboardRow[] = data.models.map((m) => {
      if (!m.name || !Number.isFinite(m.builtParts)) throw new Error('Invalid Design System Bench row');
      const metrics: Record<string, number> = {};
      if (typeof m.exact === 'number' && Number.isFinite(m.exact)) metrics.exact = m.exact;
      if (typeof m.handBuilt === 'number' && Number.isFinite(m.handBuilt)) metrics.handBuilt = m.handBuilt;
      if (typeof m.sameSystem === 'number' && Number.isFinite(m.sameSystem)) metrics.sameSystem = m.sameSystem;
      if (typeof m.scope === 'number' && Number.isFinite(m.scope)) metrics.scope = m.scope;
      if (typeof m.minutes === 'number' && Number.isFinite(m.minutes)) metrics.minutes = m.minutes;
      for (const [repoLabel, repoKey] of REPO_KEYS) {
        const v = m.byRepo?.[repoLabel];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[repoKey] = v;
      }
      const ci = typeof m.ci === 'number' && Number.isFinite(m.ci) && m.ci > 0 ? m.ci : undefined;
      return {
        model: m.name,
        score: m.builtParts,
        low: ci !== undefined ? Number((m.builtParts - ci).toFixed(2)) : undefined,
        high: ci !== undefined ? Number((m.builtParts + ci).toFixed(2)) : undefined,
        harness: m.agent || undefined,
        setting: m.effort ? `${m.effort} thinking` : undefined,
        open: typeof m.open === 'boolean' ? m.open : undefined,
        cost: typeof m.cost === 'number' && m.cost > 0 ? m.cost : undefined,
        date,
        metrics,
      };
    });
    return checked(rows, 10);
  },
};

export default board;
