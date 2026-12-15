// CHOICE: official remote-sensing leaderboard on rs-choice.github.io/#leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://rs-choice.github.io/#leaderboard';
const FEED = 'https://rs-choice.github.io/';

interface ChoiceEntry {
  name: string;
  scores?: number[];
}

const board: Leaderboard = {
  benchmark: 'choice-remote-sensing',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard published by the CHOICE authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of the six capability scores (ILC, SII, CID, AttR, AssR, and CSR).',
  parts: {
    ilc: { name: 'Image-level comprehension', group: 'Capability' },
    sii: { name: 'Single-instance identification', group: 'Capability' },
    cid: { name: 'Cross-instance discernment', group: 'Capability' },
    attr: { name: 'Attribute reasoning', group: 'Capability' },
    assr: { name: 'Association reasoning', group: 'Capability' },
    csr: { name: 'Commonsense reasoning', group: 'Capability' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const at = html.indexOf('const leaderboardData =');
    if (at < 0) throw new Error('CHOICE: inline leaderboardData not found');
    const data = jsLiteral<Record<string, ChoiceEntry[]>>(html, html.indexOf('{', at));

    const keys = ['ilc', 'sii', 'cid', 'attr', 'assr', 'csr'] as const;
    const rows: LeaderboardRow[] = [];
    for (const group of Object.values(data)) {
      if (!Array.isArray(group)) continue;
      for (const e of group) {
        if (!e?.name || !Array.isArray(e.scores) || e.scores.length < 6) continue;
        const vals = e.scores.slice(0, 6).map((v) => round(v * 100));
        const metrics: Record<string, number> = {};
        for (let i = 0; i < 6; i++) metrics[keys[i]] = vals[i];
        rows.push({
          model: guardSnapshot(e.name),
          score: round(vals.reduce((a, b) => a + b, 0) / 6),
          metrics,
        });
      }
    }
    if (!rows.length) throw new Error('CHOICE: no rows parsed');
    return rows;
  },
};

export default board;
