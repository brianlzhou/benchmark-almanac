// PhysicsArena (Monterey Labs): a frontier model drives a robot in a MuJoCo simulation from camera frames alone, one
// tool call at a time, with time paused while it thinks. Read from the home page, which the site serves with both
// tables already in the HTML:
//   - the PhysicsArena-Hard leaderboard: Pass@1 pooled over every task all models have finished (eight fresh attempts
//     a task), its 95% interval as a rounded half-width, the harness, mean output tokens per attempt, and the cost of
//     a task's eight attempts at API list prices.
//   - the coverage table: each model's passes out of eight on every listed task, kept as one part per task.
// The page also merges in a live Humans row from people playing in the browser. That row comes from a path the
// site's robots.txt disallows, so it is not read here.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://physicsarena.ai/';
/** Models on the launch board. Fewer means the page changed shape. */
const N = 6;
const EFFORTS = new Set(['minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'default']);

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** The first table with this class, as rows of raw cell HTML. */
function table(html: string, cls: string): string[][] {
  const at = html.indexOf(`<table class="${cls}"`);
  const end = html.indexOf('</table>', at);
  if (at < 0 || end < 0) throw new Error(`PhysicsArena: table "${cls}" missing`);
  const body = html.slice(at, end);
  return [...body.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((r) =>
    [...r[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => c[0]),
  );
}
/** "Gemini 4 Neon (xhigh)" as the model and its reasoning effort. */
export function entry(name: string): { model: string; setting?: string } {
  const m = name.match(/^(.*\S)\s*\(([^()]+)\)$/);
  return m && EFFORTS.has(m[2].toLowerCase()) ? { model: m[1], setting: m[2].toLowerCase() } : { model: name };
}
/** "1030k", "6.7k", "1.2M" and "950" as token counts. */
export function tokens(s: string): number | undefined {
  const m = s.replace(/,/g, '').match(/^([\d.]+)\s*([kM]?)$/);
  return m ? Math.round(Number(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'M' ? 1e6 : 1)) : undefined;
}
/** A task name as a metric key: "Jet-ski" -> "jetSki". */
export const partKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ''))
    .replace(/^\d/, (d) => `t${d}`);

const board: Leaderboard = {
  benchmark: 'physicsarena',
  url: PAGE,
  feed: `${PAGE} (the PhysicsArena-Hard leaderboard and coverage tables in the page's HTML)`,
  terms:
    'robots.txt allows the home page and disallows the data and API paths, which this importer does not read. Monterey Labs states no data license. Results are credited to Monterey Labs.',
  // API and CLI say how the makers reached each model. Both are the board's own runs of the model with the same tools.
  reference: ['API', 'CLI'],
  chart: {
    title: 'PhysicsArena-Hard: Pass@1 vs. output tokens',
    x: { key: 'tokens', label: 'Output tokens per attempt', unit: 'tokens', better: 'lower', log: true },
    y: { key: 'score', label: 'Pass@1', unit: '%', better: 'higher' },
    note: 'Pass@1 against the mean number of tokens a model generates in one attempt, reasoning included, on a log scale as on the PhysicsArena site.',
  },
  async fetch() {
    const html = await fetchText(PAGE);

    // each coverage cell says "3 of 8 rollouts passed (38%)", so the part is the exact share
    const cov = table(html, 'cov-table');
    const parts: Record<string, BoardPart> = {};
    const stats: Record<string, BoardStat> = {};
    const byModel = new Map<string, Record<string, number>>();
    const attempts = new Map<string, Set<number>>();
    for (const cells of cov.slice(1)) {
      const task = text(cells[0].match(/<span class="cov-name">(.*?)<\/span>/s)?.[1] ?? '');
      if (!task) continue;
      const key = partKey(task);
      if (parts[key]) throw new Error(`PhysicsArena: two tasks share the key "${key}"`);
      parts[key] = { name: task, group: 'Task' };
      const costKey = key + 'Cost';
      stats[costKey] = { name: task + ' · Cost of all attempts', unit: 'usd', better: 'lower' };
      for (const c of cells.slice(1)) {
        const who = c.match(/data-title="([^"]*?) · [^"]*"/)?.[1];
        const tip = c.match(/data-tip="(\d+) of (\d+) rollouts passed/);
        if (!who || !tip) continue;
        const name = who.replace(/&amp;/g, '&');
        const n = Number(tip[2]);
        if (!n) continue;
        const metrics = byModel.get(name) ?? {};
        if (key in metrics || Number(tip[1]) > n) throw new Error('PhysicsArena: invalid task result for ' + name);
        metrics[key] = Math.round((Number(tip[1]) / n) * 1000) / 10;
        // Only the enclosing cell gives the task cost. Nested links give individual run prices.
        const cost = c.split('>', 1)[0].match(/Cost for all (\d+) runs: \$([\d,]+\.\d\d)/);
        if (cost) {
          const dollars = Number(cost[2].replace(/,/g, ''));
          if (Number(cost[1]) !== n || !Number.isFinite(dollars)) throw new Error('PhysicsArena: invalid task cost');
          metrics[costKey] = dollars;
        }
        byModel.set(name, metrics);
        (attempts.get(name) ?? attempts.set(name, new Set()).get(name)!).add(n);
      }
    }
    if (Object.keys(parts).length < 20)
      throw new Error(
        `PhysicsArena: read ${Object.keys(parts).length} tasks from the coverage table, expected at least 20`,
      );
    board.parts = parts;
    board.stats = stats;
    board.exactMetrics = Object.keys(stats);
    // The two table bodies repeat the same models with and without the people who played.
    const seen = new Map<string, string>();

    const rows: LeaderboardRow[] = [];
    for (const cells of table(html, 'fc-table').slice(1)) {
      if (cells.length < 7) continue;
      const name = text(cells[1]);
      const score = Number(text(cells[2]).match(/([\d.]+)%/)?.[1]);
      // a model that has finished no task shows "Pending", and the Humans row has no model
      if (!name || !Number.isFinite(score) || /^humans?$/i.test(name)) continue;
      const half = Number(text(cells[3]).match(/±\s*([\d.]+)/)?.[1]);
      const cost = Number(
        text(cells[6])
          .match(/\$\s*([\d.,]+)/)?.[1]
          ?.replace(/,/g, ''),
      );
      const tried = [...(attempts.get(name) ?? [])];
      const signature = JSON.stringify(cells.slice(2).map(text));
      if (seen.has(name)) {
        if (seen.get(name) !== signature) throw new Error('PhysicsArena: conflicting results for ' + name);
        continue;
      }
      seen.set(name, signature);
      rows.push({
        ...entry(name),
        score,
        harness: text(cells[4]) || undefined,
        // the page prints the half-width as a whole number, so the interval is as coarse as the page's
        low: Number.isFinite(half) ? Math.max(0, Math.round((score - half) * 10) / 10) : undefined,
        high: Number.isFinite(half) ? Math.min(100, Math.round((score + half) * 10) / 10) : undefined,
        trials: tried.length === 1 ? tried[0] : undefined,
        tokens: tokens(text(cells[5])),
        cost: Number.isFinite(cost) ? cost : undefined,
        metrics: byModel.get(name),
      });
    }
    if (
      rows.length < N ||
      rows.some((r) => !r.metrics || Object.keys(parts).filter((key) => r.metrics?.[key] !== undefined).length < 20)
    )
      throw new Error(`PhysicsArena: read ${rows.length} rows with task scores, expected at least ${N}`);
    return rows;
  },
};
export default board;
