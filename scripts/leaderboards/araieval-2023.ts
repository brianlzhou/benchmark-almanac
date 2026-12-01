// ArAIEval 2023 (ArabicNLP 2023 shared task): persuasion technique detection and disinformation classification.
// Reads the four subtask sheets published in the organizers' public Google Sheet (Micro F1 per subtask).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSTVHIDvHRhA0EM5ufk20k6jFHqXq2Lh8FvU7Guk1i9zGtml_meDobvZ5cpEWfcDm_Rw2_pMWTTAx3N/pubhtml';
const BASE = PAGE.replace('/pubhtml', '/pub?output=csv&gid=');

const SHEETS: { key: string; name: string; gid: string }[] = [
  { key: 'subtask1A', name: 'Subtask 1A (Micro F1)', gid: '0' },
  { key: 'subtask1B', name: 'Subtask 1B (Micro F1)', gid: '199914129' },
  { key: 'subtask2A', name: 'Subtask 2A (Micro F1)', gid: '1518798459' },
  { key: 'subtask2B', name: 'Subtask 2B (Micro F1)', gid: '441522088' },
];

const board: Leaderboard = {
  benchmark: 'araieval-2023',
  url: PAGE,
  feed: `${BASE}<gid> (4 subtask CSV tabs)`,
  terms: 'Public Google Sheet published by the ArAIEval @ ArabicNLP 2023 shared task organizers.',
  headline: 'ArAIEval 2023 ranks teams separately on four subtasks with no combined score, so the headline is each team\'s plain mean Micro F1 across the subtasks it entered.',
  parts: Object.fromEntries(SHEETS.map((s) => [s.key, { name: s.name, group: 'Subtask' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const byTeam = new Map<string, Record<string, number>>();
    for (const s of SHEETS) {
      const csv = await fetchText(BASE + s.gid);
      for (const r of parseCsv(csv)) {
        const team = r.Team?.trim();
        const micro = Number(r['Micro F1']);
        if (!team || !Number.isFinite(micro)) continue;
        if (/^Baseline\s*\(/i.test(team)) continue;
        const m = byTeam.get(team) ?? {};
        m[s.key] = micro;
        byTeam.set(team, m);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [team, metrics] of byTeam) {
      const vals = Object.values(metrics);
      if (!vals.length) continue;
      rows.push({
        model: team,
        submitter: team,
        score: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4)),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`ArAIEval 2023: only ${rows.length} teams`);
    return rows;
  },
};

export default board;
