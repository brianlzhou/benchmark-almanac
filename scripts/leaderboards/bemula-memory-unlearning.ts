// Bemula: official leaderboard JSON at nboxff.github.io/bemula-leaderboard/data/leaderboard.json.
// Uses the Full track Bemula score (converted from 0-1 to 0-100%); attaches matching Lite track scores as a part.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://nboxff.github.io/bemula-leaderboard';
const FEED = 'https://nboxff.github.io/bemula-leaderboard/data/leaderboard.json';

interface BemulaRecord {
  method: string;
  methodUrl?: string;
  backbone: string;
  track: string;
  evaluationDate?: string | null;
  metrics?: Record<string, number | null>;
}

const board: Leaderboard = {
  benchmark: 'bemula-memory-unlearning',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the Bemula authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  harnesses: 'system',
  reference: ['Full Context'],
  parts: {
    lite: { name: 'Lite track', group: 'Track' },
  },
  stats: {
    ra: { name: 'Retention accuracy', unit: '%', better: 'higher' },
    fe: { name: 'Forgetting efficacy', unit: '%', better: 'higher' },
    pr: { name: 'Preservation rate', unit: '%', better: 'higher' },
    rla: { name: 'Relearning accuracy', unit: '%', better: 'higher' },
    ar: { name: 'Attack resistance', unit: '%', better: 'higher' },
    request_pass_rate: { name: 'Request pass rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<{ records?: BemulaRecord[] }>(FEED);
    const records = data.records ?? [];
    if (!records.length) throw new Error('Bemula: empty records list');

    const liteByKey = new Map<string, number>();
    for (const r of records) {
      if (r.track === 'Lite' && typeof r.metrics?.bemula_score === 'number') {
        liteByKey.set(`${r.backbone}||${r.method}`, round(r.metrics.bemula_score * 100));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      if (r.track !== 'Full') continue;
      const bs = r.metrics?.bemula_score;
      if (typeof bs !== 'number') continue;
      const metrics: Record<string, number> = {};
      const lite = liteByKey.get(`${r.backbone}||${r.method}`);
      if (lite !== undefined) metrics.lite = lite;
      const map: [string, string][] = [
        ['RA', 'ra'],
        ['FE', 'fe'],
        ['PR', 'pr'],
        ['RLA', 'rla'],
        ['AR', 'ar'],
        ['request_pass_rate', 'request_pass_rate'],
      ];
      for (const [src, dst] of map) {
        const v = r.metrics?.[src];
        if (typeof v === 'number') metrics[dst] = round(v * 100);
      }
      const date = r.evaluationDate && /^\d{4}-\d{2}-\d{2}$/.test(r.evaluationDate) ? r.evaluationDate : undefined;
      rows.push({
        model: guardSnapshot(r.backbone),
        harness: r.method,
        ...(date ? { date } : {}),
        ...(r.methodUrl ? { link: r.methodUrl } : {}),
        score: round(bs * 100),
        metrics,
      });
    }
    if (!rows.length) throw new Error('Bemula: no Full-track rows parsed');
    return rows;
  },
};

export default board;
