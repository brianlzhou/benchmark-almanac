import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAt, nextFlight, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

// Harbor publishes numeric values alongside formatted cells. Cross-check both before accepting a snapshot.
const PAGE = 'https://hub.harborframework.com/orgs/olamlabs/datasets/factorio-bench';
const HASH = 'aed0603754cbd57e419f120a52f0b683ce494ae8c2d332d3aa4eff7028cd0517';
const HEAD = '#|Model|Harness|Effort|pass@1 (avg@2)|± SE|Logic & Circuits|Spatial & Belts|Loops & Repair|Rail & Logistics|Defense & Siege|Submitted';
const PREFIX = '/orgs/olamlabs/datasets/factorio-bench/latest/leaderboards/main/entries/';
interface RecordRow {
  id: string;
  leaderboard_id: string;
  status: string;
  created_at: string;
  rank: number;
  metadata: Record<string, unknown>;
  metrics: Record<string, unknown>;
}
interface View {
  board: string;
  defaultBoard: string;
  rankBy: { accessor: string; direction: string }[];
  columns: { id: string; header: string; accessor: string; description?: string }[];
  rows: RecordRow[];
  canSeeHidden: boolean;
  isOwner: boolean;
}
function requireField(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('factorio-bench: ' + why);
}
function number(value: unknown, key: string, limit = 100) {
  requireField(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= limit, 'invalid ' + key);
  return value;
}

export function parseHarbor(page: string): LeaderboardRow[] {
  const visible = text(page);
  requireField(visible.includes('Details Tasks 41 Version 1.0.1 Revision 2 Published Dec 13, 2026 Visibility Public Authors Olam Labs') && page.includes('title="' + HASH + '"'), 'dataset changed');
  requireField(visible.includes('binary pass@1 averaged over 2 attempts per task, 6-hour wall-clock backstop, pause-while-thinking clock, stock harnesses'), 'method changed');
  const flight = nextFlight(page);
  const marker = '{"org":"olamlabs","name":"factorio-bench","datasetRef":"latest","boards":';
  const start = flight.indexOf(marker);
  requireField(start >= 0 && flight.lastIndexOf(marker) === start, 'missing or ambiguous leaderboard');
  const view = jsonAt<View>(flight, start);
  requireField(view.board === 'main' && view.defaultBoard === view.board && view.canSeeHidden === false && view.isOwner === false, 'wrong view');
  requireField(view.rankBy[0]?.accessor === 'metrics.pass_at_1' && view.rankBy[0].direction === 'desc', 'ranking changed');
  requireField(view.columns.map(c => c.accessor).join('|') === 'metadata.model|metadata.harness|metadata.effort|metrics.pass_at_1|metrics.se|metrics.logic|metrics.spatial|metrics.loops|metrics.rail|metrics.defense', 'metric accessors changed');
  requireField(view.columns.slice(3).map(c => c.description).join('|') === "Mean binary pass@1 (avg@2) across all 41 tasks|One standard error across rollout attempts (percentage points)|Logic & Circuits (7 tasks, % of attempts passed)|Spatial & Belt Routing (7 tasks, % of attempts passed)|Self-Sustaining Loops & Factory Repair (10 tasks, % of attempts passed)|Rail & Logistics (6 tasks, % of attempts passed)|Base Defense & Siege (11 tasks, % of attempts passed)", 'metric definitions changed');
  const all = tables(page);
  const [header, ...body] = all[0] ?? [];
  requireField(all.length === 1 && header?.map(c => c.text).join('|') === HEAD, 'table headings changed');
  const count = visible.match(/\b(\d+) entries · Updated\b/);
  requireField(count && body.length === Number(count[1]) && body.length === view.rows.length && body.length >= 17, 'incomplete result set');
  const ids = new Set<string>();
  const settings = new Set<string>();
  return body.map((cells, index) => {
    const row = view.rows[index];
    const r = cells.map(cell => cell.text);
    requireField(r.length === header.length && r[0] === String(index + 1) && row.rank === index + 1, 'row order changed');
    requireField(row.status === 'display' && row.leaderboard_id === 'cdbb12ad-10cb-4e8b-afd4-121d54b0e67c', 'unexpected row source');
    requireField(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.id) && !ids.has(row.id), 'missing or repeated entry id');
    ids.add(row.id);
    const link = PREFIX + row.id;
    requireField(cells[1].html.includes('href="' + link + '"'), 'entry link mismatch');
    const [, model, harness, effort] = r;
    const meta = row.metadata;
    requireField(model && model !== '—' && model === meta.model && harness && harness !== '—' && harness === meta.harness && effort && effort === meta.effort, 'identity mismatch');
    const key = JSON.stringify([model, harness, effort]);
    requireField(!settings.has(key), 'repeated model, harness and effort');
    settings.add(key);
    const date = row.created_at.match(/^\$D(\d{4}-\d{2}-\d{2})T/)?.[1];
    requireField(date && new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) === r[11], 'submission date mismatch');
    const m = row.metrics;
    const metrics: Record<string, number> = {};
    const setting = effort === '—' ? undefined : effort;
    const spread: { low?: number; high?: number } = {};
    const score = number(m.pass_at_1, 'pass@1');
    requireField(Number(score.toFixed(1)) === score && m.pass_at_1_display === r[4] && r[4] === score.toFixed(1) + '%', 'headline mismatch');
    requireField(r[5] === m.se_display, 'standard error mismatch');
    if (m.se === null) {
      requireField(r[5] === '—', 'missing standard error');
    } else {
      metrics.se = number(m.se, 'standard error');
      if (metrics.se > 0) {
        spread.low = Number((score - metrics.se).toFixed(1));
        spread.high = Number((score + metrics.se).toFixed(1));
      }
      requireField(Number(metrics.se.toFixed(1)) === metrics.se && r[5] === '± ' + metrics.se.toFixed(1) + '%', 'invalid standard error');
    }
    for (const [i, key] of ['logic', 'spatial', 'loops', 'rail', 'defense'].entries()) {
      const cell = r[i + 6];
      requireField(m[key + '_display'] === cell, key + ' display mismatch');
      if (m[key] === null) {
        requireField(cell === '—', key + ' missing');
      } else {
        metrics[key] = number(m[key], key);
        requireField(Math.round(metrics[key]) + '%' === cell, key + ' value mismatch');
      }
    }
    return { model, harness, ...(setting ? { setting } : {}), score, date, link: new URL(link, PAGE).href, trials: 2, ...spread, ...(Object.keys(metrics).length ? { metrics } : {}) };
  });
}

const board: Leaderboard = {
  benchmark: 'factorio-bench',
  url: PAGE,
  feed: PAGE,
  terms: 'The author publishes this public leaderboard on Harbor Hub. The page gives no separate reuse license for scores.',
  harnesses: 'system',
  parts: {
    logic: { name: 'Logic & Circuits', note: 'Pass rate across seven tasks.' },
    spatial: { name: 'Spatial & Belts', note: 'Pass rate across seven tasks.' },
    loops: { name: 'Loops & Repair', note: 'Pass rate across ten tasks.' },
    rail: { name: 'Rail & Logistics', note: 'Pass rate across six tasks.' },
    defense: { name: 'Defense & Siege', note: 'Pass rate across eleven tasks.' },
  },
  // data/intervals.json labels these bounds as one standard error. Keep the printed SE in metrics.se.
  async fetch() {
    return parseHarbor(await fetchText(PAGE));
  },
};
export default board;
