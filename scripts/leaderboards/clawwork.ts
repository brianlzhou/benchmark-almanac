// ClawWork (HKUDS): economic survival benchmark where agents start with $10 and earn income across GDPVal tasks.
// Reads data/leaderboard.json, data/settings/displaying-names.json, and data/settings/hidden-agents.json from
// the GitHub Pages site. Custom agent frameworks such as ATIC are separated via harnesses: 'system'.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const BASE = 'https://hkuds.github.io/ClawWork';
const FEED = `${BASE}/data/leaderboard.json`;
const NAMES = `${BASE}/data/settings/displaying-names.json`;
const HIDDEN = `${BASE}/data/settings/hidden-agents.json`;

interface ClawAgent {
  signature: string;
  current_balance?: number;
  net_worth?: number;
  total_token_cost?: number;
  total_work_income?: number;
  num_tasks?: number;
  avg_eval_score?: number;
  wc_series?: { timestamp?: string; wall_clock_seconds?: number | null }[];
}

const board: Leaderboard = {
  benchmark: 'clawwork',
  url: BASE,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by HKUDS. Robots.txt returns 404 and the project publishes open benchmark results.',
  harnesses: 'system',
  reference: ['ClawWork'],
  costPer: 'run',
  stats: {
    wallSeconds: { name: 'Total task wall time', unit: 'seconds', better: 'lower', note: 'ClawWork sums the wall-clock duration of each completed task.' },
    hourlyRate: { name: 'Work income per hour', unit: 'usd', better: 'higher', note: 'Total work income divided by task wall time in hours, as on the ClawWork leaderboard.' },
    workIncome: { name: 'Total Work Income', unit: 'usd', better: 'higher' },
    avgQuality: { name: 'Average Evaluation Quality', unit: '%', better: 'higher' },
    tasksCompleted: { name: 'Tasks Completed', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [lb, displayNames, hiddenObj] = await Promise.all([
      fetchJson<{ agents?: ClawAgent[] }>(FEED),
      fetchJson<Record<string, string>>(NAMES).catch(() => ({}) as Record<string, string>),
      fetchJson<{ hidden?: string[] }>(HIDDEN).catch(() => ({ hidden: [] })),
    ]);
    const hidden = new Set(hiddenObj.hidden ?? []);
    const agents = lb.agents ?? [];
    const rows: LeaderboardRow[] = [];
    for (const a of agents) {
      if (!a.signature || hidden.has(a.signature)) continue;
      const balance = typeof a.net_worth === 'number' ? a.net_worth : a.current_balance;
      if (typeof balance !== 'number' || !Number.isFinite(balance)) continue;
      const display = (displayNames[a.signature] ?? a.signature).trim();
      let model = display;
      let harness = 'ClawWork';
      const plusMatch = display.match(/^([A-Za-z0-9_-]+)\s*\+\s*(.+)$/);
      if (plusMatch) {
        harness = plusMatch[1].trim();
        model = plusMatch[2].trim();
      } else if (/^ATIC[- ]/i.test(display)) {
        harness = 'ATIC';
        model = display;
      }
      const metrics: Record<string, number> = {};
      if (typeof a.total_work_income === 'number' && Number.isFinite(a.total_work_income)) metrics.workIncome = round(a.total_work_income, 2);
      if (typeof a.avg_eval_score === 'number' && Number.isFinite(a.avg_eval_score)) metrics.avgQuality = round(a.avg_eval_score * 100, 2);
      if (typeof a.num_tasks === 'number' && Number.isFinite(a.num_tasks)) metrics.tasksCompleted = a.num_tasks;
      // The leaderboard accumulates wc_series once per completed task. balance_history includes
      // repeated balance events, and its date is the simulated workday. Use the final task timestamp.
      const tasks = a.wc_series;
      let date: string | undefined;
      if (Array.isArray(tasks) && tasks.length && tasks.length === a.num_tasks) {
        if (tasks.every(t => typeof t.wall_clock_seconds === 'number' && Number.isFinite(t.wall_clock_seconds) && t.wall_clock_seconds >= 0)) {
          const seconds = tasks.reduce((sum, t) => sum + t.wall_clock_seconds!, 0);
          metrics.wallSeconds = seconds;
          if (seconds > 0 && typeof a.total_work_income === 'number' && Number.isFinite(a.total_work_income)) {
            metrics.hourlyRate = a.total_work_income / (seconds / 3600);
          }
        }
        const days = tasks.map(t => t.timestamp?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/)?.[1]);
        if (days.every((day, i) => !!day && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day)
          && (i === 0 || day >= days[i - 1]!))) date = days.at(-1);
      }
      rows.push({
        model: guardSnapshot(model),
        score: round(balance, 2),
        date,
        harness,
        cost: typeof a.total_token_cost === 'number' && a.total_token_cost > 0 ? a.total_token_cost : undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 4) throw new Error(`ClawWork expected >= 4 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
