import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export const roboHome = 'https://robosimready.github.io/';
export const roboFeed = roboHome + 'data/summary.json';
export const roboFigures = roboHome + 'data/figures.json';
export const engines = { mujoco: 'MuJoCo 4.0.0', isaac: 'Isaac Sim 6.2' };
export const tracks = ['scenes', 'objects', 'demos'] as const;
// The launchers belong to these published runs. See 2612.00957v1 §5.1 and Appendix A8.
export const launchers: Record<string, string> = {
  'claude-opus-5-5': 'Claude Code', 'gpt-6.1-sol': 'Codex CLI', 'gpt-6-astra': 'Codex CLI',
  'deepseek-v4.1-flash': 'CodeBuddy', 'glm-5.3-flash': 'CodeBuddy', 'kimi-k3.1-pro': 'CodeBuddy', 'hunyuan-4': 'CodeBuddy',
};
type Track = typeof tracks[number];
type Engine = keyof typeof engines;
type Run = { engine: Engine; agent: string };
type Cost = { minutes: number; input_million: number; output_thousand: number; usd: number };
type Result = Run & {
  split: 'public' | 'private' | 'all'; budget: number; source: string; overall: number; ci: [number, number] | null;
  tracks: Record<Track, { score: number }>; cost: Cost; coverageFlags: string[];
};
type Definition = { label: string; unit: string; direction: 'higher' | 'lower' | null; aggregation: 'mean' | 'median' };
export type Summary = {
  agents: Record<string, string>;
  tracks: Record<Track, { label: string; public: number; private: number }>;
  rows: Result[];
  definitions: Record<Track, Record<string, Definition>>;
  detail: (Run & { track: Track; split: 'public' | 'private'; budget: number; metrics: Record<string, number | null> })[];
  perTrackCost: (Run & { track: Track; split: 'all' | 'private'; budget: number; cost: Cost })[];
  budgetMetrics: (Run & { panel: string; budget_min: number; value: number; n: number })[];
  roomTasks: { task: string; engine: Engine; robot: string; passed: number; total: number }[];
};
export type Figures = {
  radar: Record<Track, { axes: string[]; agents: Record<string, number[]> }>;
  sankey: Record<Track, { n: number; flows: [string, string, number][] }>;
  budget: (Run & { panel: string; budget: number; value: number; n: number })[];
  trajectories: Record<string, { n: number; acts: string[]; grid: number[][]; stop: number[]; calls: number }>;
};

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('RoboSimReady: review ' + field);
}

export function roboBoardRows(d: Pick<Summary, 'agents' | 'rows'>): LeaderboardRow[] {
  const rows = d.rows.filter(r => r.split === 'all');
  const seen = new Set<string>();
  check(rows.length === 12, 'complete runs');
  return rows.map(r => {
    const key = r.engine + '/' + r.agent;
    check(!seen.has(key) && Object.hasOwn(engines, r.engine) && Object.hasOwn(launchers, r.agent) &&
      d.agents[r.agent] && r.agent !== 'gpt-6-astra' && r.source === 'tables/main.tex' &&
      r.budget === 45 && !r.coverageFlags.length, 'full 45-minute session');
    seen.add(key);
    const points = tracks.map(t => r.tracks[t].score);
    check(r.ci && r.ci.length === 2 && [...points, ...r.ci, r.overall].every(x => Number.isFinite(x) && x >= 0 && x <= 100) &&
      r.ci[0] <= r.overall && r.overall <= r.ci[1], 'scores and interval');
    const { minutes, input_million, output_thousand, usd } = r.cost;
    const tokens = output_thousand * 1000;
    check([minutes, input_million, output_thousand, usd].every(x => Number.isFinite(x) && x > 0) &&
      Number.isSafeInteger(tokens), 'session costs');
    // Track scores come from rounded category values. The site publishes the original overall separately.
    return {
      model: d.agents[r.agent], harness: launchers[r.agent], setting: engines[r.engine] + ', 45 min',
      score: r.overall, low: r.ci[0], high: r.ci[1], cost: usd, tokens,
      metrics: { scenes: points[0], objects: points[1], demos: points[2], minutes, input: input_million },
      preserveSourceNumbers: true, preserveCostPrecision: true,
    };
  });
}

// Both data files belong to one fixed run. Changes require a coverage and identity review
// against the paper tables before refreshing any score or replacing a blank.
function published<T>(source: string, sha: string, name: string): T {
  check(createHash('sha256').update(source.trim()).digest('hex') === sha, name);
  return JSON.parse(source) as T;
}

export async function readRoboSimReady(read: (url: string) => Promise<string>) {
  const html = await read(roboHome);
  check(html.includes('id="leaderboard"') && html.includes('Overall score /100, one 45-minute session per item.') &&
    html.includes('Whiskers: 95% CI.') && html.includes('data-v="all" aria-pressed="true">All items') &&
    html.includes('href="data/summary.json"') && html.includes('src="home.js"') && html.includes('src="figures.js"') &&
    html.includes('Public metrics, 0–100, mean of both engines.') && html.includes('All public sessions, both engines.') &&
    html.includes('median and IQR stop time.'), 'project page');
  const home = await read(roboHome + 'home.js');
  check(home.includes("const board = {engine: 'mujoco', split: 'all'}") && home.includes("json('data/summary.json')") &&
    home.includes('summary.rows.filter(r => r.engine === board.engine && r.split === board.split && r.budget === 45)') &&
    home.includes('r.overall.toFixed(1)'), 'board selection');
  const charts = await read(roboHome + 'figures.js');
  check(charts.includes("fetch('data/figures.json')") && charts.includes('const [q1, q2, q3] = T.stop.map') &&
    charts.includes('T.acts.indexOf(key)') && charts.includes('% of budget · calls'), 'figure definitions');
  const summary = published<Summary>(await read(roboFeed),
    'baacd2f451e7aadef2eb36145c868a48c70233899617160865446ad8c0005a19', 'summary');
  const figures = published<Figures>(await read(roboFigures),
    '219eee9cfd950c86d26db2f50bc368f37b0c50c3a595e58891726f44e55575aa', 'figures');
  check(summary.rows.length === 38 && summary.detail.length === 72 && summary.perTrackCost.length === 42 &&
    summary.budgetMetrics.length === 144 && figures.budget.length === 144 &&
    summary.roomTasks.length === 26 && Object.keys(figures.trajectories).length === 6, 'coverage');
  return { rows: roboBoardRows(summary), summary, figures };
}
