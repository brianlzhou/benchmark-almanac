// NLPCC 2023 Shared Task 7 (Essay Coherence): four ranked best-per-team tracks in the official GitHub README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const PAGE = 'https://github.com/cubenlp/NLPCC-2023-Shared-Task7#排行榜';
const FEED = 'https://raw.githubusercontent.com/cubenlp/NLPCC-2023-Shared-Task7/main/README.md';

const TRACKS: { key: string; name: string; heading: RegExp; scoreCol: string }[] = [
  { key: 'track1', name: 'Track 1 Accuracy', heading: /^##\s+Track 1\b.*每队历史最好成绩排行榜/m, scoreCol: 'Accuracy' },
  { key: 'track2', name: 'Track 2 Final Accuracy', heading: /^##\s+Track 2\b.*每队历史最好成绩排行榜/m, scoreCol: 'Final Accuracy' },
  { key: 'track3', name: 'Track 3 Accuracy', heading: /^##\s+Track 3\b.*每队历史最好成绩排行榜/m, scoreCol: 'Accuracy' },
  { key: 'track4', name: 'Track 4 Accuracy', heading: /^##\s+Track 4\b.*每队历史最好成绩排行榜/m, scoreCol: 'Accuracy' },
];

const board: Leaderboard = {
  benchmark: 'nlpcc-essay-coherence-2023',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub README published by the NLPCC 2023 Shared Task 7 organizers.',
  headline: 'The organizers rank four tracks separately with no combined score, so the headline is each team\'s plain mean accuracy across the tracks it entered.',
  parts: Object.fromEntries(TRACKS.map((t) => [t.key, { name: t.name, group: 'Track' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const byTeam = new Map<string, { org?: string; metrics: Record<string, number> }>();
    for (const t of TRACKS) {
      const m = t.heading.exec(md);
      if (!m) throw new Error(`NLPCC 2023 missing section for ${t.key}`);
      const section = md.slice(m.index + m[0].length).split(/\n#{2,3}\s/)[0];
      const tbl = markdownTables(section)[0];
      if (!tbl || tbl.length < 2) throw new Error(`NLPCC 2023 missing table for ${t.key}`);
      const head = tbl[0];
      const idxTeam = head.indexOf('Team Name');
      const idxOrg = head.indexOf('Organization');
      const idxScore = head.indexOf(t.scoreCol);
      if (idxTeam < 0 || idxScore < 0) throw new Error(`NLPCC 2023 unexpected columns for ${t.key}`);
      for (const r of tbl.slice(1)) {
        const team = r[idxTeam]?.trim();
        const val = Number(r[idxScore]);
        if (!team || !Number.isFinite(val)) continue;
        const entry = byTeam.get(team) ?? { org: idxOrg >= 0 ? r[idxOrg]?.trim() : undefined, metrics: {} };
        entry.metrics[t.key] = val;
        byTeam.set(team, entry);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [team, { org, metrics }] of byTeam) {
      const vals = Object.values(metrics);
      if (!vals.length) continue;
      rows.push({
        model: team,
        submitter: org || team,
        date: '2023-05-31',
        score: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`NLPCC 2023: only ${rows.length} teams`);
    return rows;
  },
};

export default board;
