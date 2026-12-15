import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.11042';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'workflow-gym',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Average end-to-end task pass rate (%) over 338 professional GUI workflows (3 trials each, 1,014 runs, without tutorials) from Table 2 of arXiv:2606.11042. Easy, Medium, and Hard pass rates are in parts, while Pass@3, 6 domain pass rates (Table 3), and tutorial-guided pass rate (Table 4) are in stats.',
  headline: 'Average pass rate across 338 professional GUI workflows (Table 2)',
  parts: {
    easy: { name: 'Easy', unit: '%', better: 'higher', note: 'Average pass rate on Easy workflows (Table 2)' },
    medium: { name: 'Medium', unit: '%', better: 'higher', note: 'Average pass rate on Medium workflows (Table 2)' },
    hard: { name: 'Hard', unit: '%', better: 'higher', note: 'Average pass rate on Hard workflows (Table 2)' },
  },
  stats: {
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Pass@3 across 3 trials per workflow (Table 2)' },
    dataAnalysis: { name: 'Data Analysis', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    engDesign: { name: 'Eng & Design', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    finManagement: { name: 'Fin & Management', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    geoEnv: { name: 'Geo & Environment', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    mmCreative: { name: 'MM & Creative', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    sciComputing: { name: 'Sci Computing', unit: '%', better: 'higher', note: 'Domain average pass rate (Table 3)' },
    withTutorial: { name: 'With Tutorial', unit: '%', better: 'higher', note: 'Pass rate when given step-by-step text tutorials (Table 4)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Workflow-GYM/i.test(t.caption));
    if (!t2) throw new Error('workflow-gym: Table 2 not found');

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /domains/i.test(t.caption));
    const domMap = new Map<string, Record<string, number>>();
    const domKeys = ['dataAnalysis', 'engDesign', 'finManagement', 'geoEnv', 'mmCreative', 'sciComputing'] as const;
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!name || /All Models/i.test(name)) continue;
        const m: Record<string, number> = {};
        for (let i = 0; i < domKeys.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) m[domKeys[i]] = round(v);
        }
        domMap.set(name.toLowerCase(), m);
      }
    }

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /tutorial/i.test(t.caption));
    const tutMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const wt = firstNum(r[2]);
        if (name && wt !== undefined) tutMap.set(name.toLowerCase(), round(wt));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[1]);
      const p3 = firstNum(r[2]);
      const easy = firstNum(r[3]);
      const med = firstNum(r[4]);
      const hard = firstNum(r[5]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (easy !== undefined) metrics.easy = round(easy);
      if (med !== undefined) metrics.medium = round(med);
      if (hard !== undefined) metrics.hard = round(hard);
      if (p3 !== undefined) metrics.passAt3 = round(p3);
      const lk = raw.toLowerCase();
      const dm = domMap.get(lk);
      if (dm) Object.assign(metrics, dm);
      if (tutMap.has(lk)) metrics.withTutorial = tutMap.get(lk)!;

      rows.push({
        model: guardSnapshot(raw),
        score: round(avg),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
