// BEAVER: official leaderboard JSON at beaverbench.github.io/data/leaderboard.json.
// Headline score is Setting 0 (end-to-end execution accuracy with no subtask annotations).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://beaverbench.github.io/';
const FEED = 'https://beaverbench.github.io/data/leaderboard.json';

interface BeaverEntry {
  method?: string;
  model: string;
  submission_date?: string;
  scores?: (number | null)[];
}

const board: Leaderboard = {
  benchmark: 'beaver',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  reference: ['Few-shot'],
  terms: 'Public leaderboard JSON published by the BEAVER authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  aliases: {
    'GPT-o4-mini': 'o4-mini',
  },
  stats: {
    setting1: {
      name: 'Execution accuracy (Setting 1)',
      unit: '%',
      better: 'higher',
      note: 'Execution accuracy with schema-linking subtask annotations.',
    },
    setting2: {
      name: 'Execution accuracy (Setting 2)',
      unit: '%',
      better: 'higher',
      note: 'Execution accuracy with schema-linking, domain knowledge, and query decomposition annotations.',
    },
  },
  async fetch() {
    const data = await fetchJson<{ entries?: BeaverEntry[] }>(FEED);
    const entries = data.entries ?? [];
    if (!entries.length) throw new Error('BEAVER: empty entries list');
    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      const s0 = e.scores?.[0];
      if (typeof s0 !== 'number') continue;
      const metrics: Record<string, number> = {};
      if (typeof e.scores?.[1] === 'number') metrics.setting1 = e.scores[1];
      if (typeof e.scores?.[2] === 'number') metrics.setting2 = e.scores[2];
      const date = e.submission_date && /^\d{4}-\d{2}-\d{2}$/.test(e.submission_date) ? e.submission_date : undefined;
      rows.push({
        model: guardSnapshot(e.model),
        ...(e.method ? { harness: e.method } : {}),
        ...(date ? { date } : {}),
        score: s0,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('BEAVER: no valid rows');
    return rows;
  },
};

export default board;
