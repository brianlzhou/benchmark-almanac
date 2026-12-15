import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://deepsoftwareanalytics.github.io/omnigirl_leaderboard.html';
const FEED = 'https://deepsoftwareanalytics.github.io/results/results.json';

interface OmniGirlEntry {
  method: string;
  model: string;
  '%resolved_full'?: number | null;
  '%resolved_python'?: number | null;
  '%resolved_java'?: number | null;
  '%resolved_javascript'?: number | null;
  '%resolved_typescript'?: number | null;
  date?: string;
}

const toPct = (v: number | null | undefined): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? round(v < 1 ? v * 100 : v, 2) : undefined;

const board: Leaderboard = {
  benchmark: 'omnigirl',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  terms: 'The benchmark authors publish this public JSON leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Claude-3.5-Sonnet-2024-06-25': 'claude-3-5-sonnet',
  },
  parts: {
    python: { name: 'Python', group: 'Language' },
    java: { name: 'Java', group: 'Language' },
    javascript: { name: 'JavaScript', group: 'Language' },
    typescript: { name: 'TypeScript', group: 'Language' },
  },
  async fetch() {
    const data = await fetchJson<Record<string, OmniGirlEntry>>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const entry of Object.values(data)) {
      if (!entry?.model || !entry?.method) continue;
      if (/oracle/i.test(entry.method)) continue;
      const score = toPct(entry['%resolved_full']);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const py = toPct(entry['%resolved_python']);
      const ja = toPct(entry['%resolved_java']);
      const js = toPct(entry['%resolved_javascript']);
      const ts = toPct(entry['%resolved_typescript']);
      if (py !== undefined) metrics.python = py;
      if (ja !== undefined) metrics.java = ja;
      if (js !== undefined) metrics.javascript = js;
      if (ts !== undefined) metrics.typescript = ts;

      const row: LeaderboardRow = {
        model: guardSnapshot(entry.model.trim()),
        harness: entry.method.trim(),
        score,
        metrics,
      };
      const date = isoDate(entry.date);
      if (date) row.date = date;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No OmniGIRL rows parsed');
    return rows;
  },
};

export default board;
