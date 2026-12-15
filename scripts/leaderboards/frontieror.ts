// FrontierOR: models write operations-research optimization solvers evaluated against Gurobi across 180 full tasks.
// Headline score is QTE (Quality-Time Efficiency, 0 to 1, higher is better) from the newest snapshot's
// leaderboard_standard.csv. Each one-shot model's QTE on the 50-task Hard subset (leaderboard_hard.csv) is kept in
// parts; self-evolving agent frameworks only run the 50-task Hard split and are excluded from full-benchmark rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';

const SITE = 'https://www.frontieror.org';
const INDEX = `${SITE}/data/snapshots/index.json`;

interface SnapshotIndex {
  latest?: string;
  snapshots?: { date: string }[];
}

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function parseDate(raw: string | undefined, fallback: string): string {
  const m = raw?.trim().match(/^([A-Za-z]{3})\s+(\d{1,2}),\s*(\d{4})$/);
  if (m && MONTHS[m[1].toLowerCase()]) {
    return `${m[3]}-${MONTHS[m[1].toLowerCase()]}-${m[2].padStart(2, '0')}`;
  }
  return fallback;
}

const board: Leaderboard = {
  benchmark: 'frontieror',
  url: `${SITE}/leaderboard.html`,
  feed: `${INDEX} (and newest snapshot leaderboard_standard.csv, leaderboard_hard.csv)`,
  terms: 'Public CSV snapshots hosted on frontieror.org; robots.txt is absent and the FrontierOR repository is open source.',
  parts: {
    hard: { name: 'Hard (50 tasks)', group: 'Split', note: 'QTE on the 50-task Hard subset.' },
  },
  stats: {
    execRate: { name: 'Execution rate', unit: 'score', better: 'higher', note: 'Share of tasks whose tiny-instance program executes without runtime errors.' },
    feasibility: { name: 'Feasibility', unit: 'score', better: 'higher', note: 'Share of large instances returning a feasible solution within budget.' },
    solQuality: { name: 'Solution quality', unit: 'score', better: 'higher', note: 'Share of large instances within 1% of or better than the Gurobi reference.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const idx = await fetchJson<SnapshotIndex>(INDEX);
    const snap = idx.latest || idx.snapshots?.map((s) => s.date).sort().at(-1);
    if (!snap || !/^\d{4}-\d{2}-\d{2}$/.test(snap)) throw new Error('FrontierOR snapshot date missing');
    const [stdText, hardText] = await Promise.all([
      fetchText(`${SITE}/data/snapshots/${snap}/leaderboard_standard.csv`),
      fetchText(`${SITE}/data/snapshots/${snap}/leaderboard_hard.csv`),
    ]);
    const hardByName = new Map<string, number>();
    for (const r of parseCsv(hardText)) {
      if ((r.kind || 'model') !== 'model') continue;
      const qte = Number(r.qte);
      if (r.name?.trim() && Number.isFinite(qte)) hardByName.set(r.name.trim(), qte);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(stdText)) {
      const name = r.name?.trim();
      const qte = Number(r.qte);
      if (!name || !Number.isFinite(qte)) continue;
      const metrics: Record<string, number> = {};
      const execRate = Number(r.exec_rate);
      const feasibility = Number(r.feasibility);
      const solQuality = Number(r.sol_quality);
      if (r.exec_rate?.trim() && Number.isFinite(execRate)) metrics.execRate = execRate;
      if (r.feasibility?.trim() && Number.isFinite(feasibility)) metrics.feasibility = feasibility;
      if (r.sol_quality?.trim() && Number.isFinite(solQuality)) metrics.solQuality = solQuality;
      const hard = hardByName.get(name);
      if (hard !== undefined) metrics.hard = hard;
      rows.push({
        model: name,
        score: qte,
        date: parseDate(r.date, snap),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 7) throw new Error(`FrontierOR: expected at least 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
