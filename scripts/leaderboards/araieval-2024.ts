// ArAIEval 2024 (ArabicNLP 2024 shared task): persuasion span detection and multimodal meme classification.
// Reads the four task sheets published in the organizers' public Google Sheet.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSUWeVZvAZlZzISgb0UNasOgkYAdl81KVAn6vOGs33OogIp430o89uosuywl16Ja3CivvPGYK3iGMaw/pubhtml';
const BASE = PAGE.replace('/pubhtml', '/pub?output=csv&gid=');

const SHEETS: { key: string; name: string; gid: string; col: string }[] = [
  { key: 'task1', name: 'Task 1 (Micro F1)', gid: '0', col: 'Micro F1' },
  { key: 'task2A', name: 'Task 2A (Macro F1)', gid: '1737414045', col: 'Macro F1' },
  { key: 'task2B', name: 'Task 2B (Macro F1)', gid: '179714636', col: 'Macro F1' },
  { key: 'task2C', name: 'Task 2C (Macro F1)', gid: '1110360786', col: 'Macro F1' },
];

const board: Leaderboard = {
  benchmark: 'araieval-2024',
  url: PAGE,
  feed: `${BASE}<gid> (4 task CSV tabs)`,
  terms: 'Public Google Sheet published by the ArAIEval @ ArabicNLP 2024 shared task organizers.',
  headline: 'ArAIEval 2024 scores Task 1 by Micro F1 and Tasks 2A to 2C by Macro F1 with no combined score, so the headline is each team\'s plain mean across the tasks it entered.',
  parts: Object.fromEntries(SHEETS.map((s) => [s.key, { name: s.name, group: 'Task' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const byTeam = new Map<string, Record<string, number>>();
    for (const s of SHEETS) {
      const csv = await fetchText(BASE + s.gid);
      for (const r of parseCsv(csv)) {
        const team = r.Team?.trim();
        const val = Number(r[s.col]);
        if (!team || !Number.isFinite(val)) continue;
        if (/^Baseline\s*\(/i.test(team)) continue;
        const m = byTeam.get(team) ?? {};
        m[s.key] = val;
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
    if (rows.length < 10) throw new Error(`ArAIEval 2024: only ${rows.length} teams`);
    return rows;
  },
};

export default board;
