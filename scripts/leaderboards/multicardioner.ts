// MultiCardioNER (BioASQ shared task): disease and medication NER in Spanish, English, and Italian cardiology records.
// Reads the four official track results tables published by BioASQ (microaveraged F1, precision, and recall).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const PAGE = 'https://participants-area.bioasq.org/results/MultiCardioNER/';

const TRACKS: { key: string; name: string }[] = [
  { key: 'track1', name: 'Track 1 (Diseases ES)' },
  { key: 'track2Es', name: 'Track 2 - ES (Medications)' },
  { key: 'track2En', name: 'Track 2 - EN (Medications)' },
  { key: 'track2It', name: 'Track 2 - IT (Medications)' },
];

const board: Leaderboard = {
  benchmark: 'multicardioner',
  url: PAGE,
  feed: PAGE,
  terms: 'Public shared-task results page published by the BioASQ Challenge; robots.txt returns 404.',
  headline: 'BioASQ scores four tracks separately with no combined total, so the headline is each run\'s plain mean F1 across the tracks it entered.',
  parts: Object.fromEntries(TRACKS.map((t) => [t.key, { name: t.name, group: 'Track' }])),
  stats: {
    precision: { name: 'Mean precision', unit: 'score', better: 'higher' },
    recall: { name: 'Mean recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scoreTables = tables(html).filter((t) => t[0]?.[0]?.text === 'Team Name' && t[0]?.[4]?.text === 'F1');
    if (scoreTables.length !== 4) throw new Error(`MultiCardioNER: expected 4 score tables, found ${scoreTables.length}`);
    const byRun = new Map<string, { team: string; metrics: Record<string, number>; ps: number[]; rs: number[] }>();
    for (let i = 0; i < 4; i++) {
      const track = TRACKS[i];
      for (const r of scoreTables[i].slice(1)) {
        const team = r[0]?.text.trim();
        const run = r[1]?.text.trim();
        const p = num(r[2]?.text);
        const rec = num(r[3]?.text);
        const f1 = num(r[4]?.text);
        if (!team || !run || f1 === undefined) continue;
        const id = `${team} / ${run}`;
        const entry = byRun.get(id) ?? { team, metrics: {}, ps: [], rs: [] };
        entry.metrics[track.key] = f1;
        if (p !== undefined) entry.ps.push(p);
        if (rec !== undefined) entry.rs.push(rec);
        byRun.set(id, entry);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [id, entry] of byRun) {
      const f1s = Object.values(entry.metrics);
      if (!f1s.length) continue;
      const metrics = { ...entry.metrics };
      if (entry.ps.length) metrics.precision = Number((entry.ps.reduce((a, b) => a + b, 0) / entry.ps.length).toFixed(4));
      if (entry.rs.length) metrics.recall = Number((entry.rs.reduce((a, b) => a + b, 0) / entry.rs.length).toFixed(4));
      rows.push({
        model: id,
        submitter: entry.team,
        score: Number((f1s.reduce((a, b) => a + b, 0) / f1s.length).toFixed(4)),
        metrics,
      });
    }
    if (rows.length < 40) throw new Error(`MultiCardioNER: only ${rows.length} runs`);
    return rows;
  },
};

export default board;
