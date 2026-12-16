import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAt, nextFlight, tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

// Harbor publishes numeric values alongside formatted cells. Cross-check both before accepting a snapshot.
const PAGE = 'https://hub.harborframework.com/orgs/vespperhq/datasets/docx-bench';
const HASH = 'ee10a492f247d1943847790c21203f80ec9b4c394d8245331a87d821d2fc755c';
const HEAD = '#|Model|Agent|Effort|Pass Rate|Mean Rubric|Cost / Task|Cost / Pass|Latency (p50 / p90)|Mean Input Tokens (Cache)|Submitted|Timeouts';
const TIMEOUTS_FIRST = HEAD.replace('Submitted|Timeouts', 'Timeouts|Submitted');
const PREFIX = '/orgs/vespperhq/datasets/docx-bench/latest/leaderboards/baselines/entries/';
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
  if (!ok) throw new Error('docx-bench: ' + why);
}
function number(value: unknown, key: string, limit = 100) {
  requireField(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= limit, 'invalid ' + key);
  return value;
}

export function parseHarbor(page: string): LeaderboardRow[] {
  const visible = text(page);
  requireField(visible.includes('Details Tasks 919 Version 1.1.0 Revision 2 Published Dec 12, 2026 Visibility Public Authors Vespper Team') && page.includes('title="' + HASH + '"'), 'dataset changed');
  requireField(visible.includes('919 DocxBench tasks (28,894 rubric criteria) with pi v1.7.0, python-docx 1.2.0, and LibreOffice in Harbor 1.4 sandboxes.'), 'method changed');
  const flight = nextFlight(page);
  const marker = '{"org":"vespperhq","name":"docx-bench","datasetRef":"latest","boards":';
  const start = flight.indexOf(marker);
  requireField(start >= 0 && flight.lastIndexOf(marker) === start, 'missing or ambiguous leaderboard');
  const view = jsonAt<View>(flight, start);
  requireField(view.board === 'baselines' && view.defaultBoard === view.board && view.canSeeHidden === false && view.isOwner === false, 'wrong view');
  requireField(view.rankBy[0]?.accessor === 'metrics.pass_rate_pct' && view.rankBy[0].direction === 'desc', 'ranking changed');
  requireField(view.columns.map(c => c.accessor).join('|') === 'metadata.model|metadata.agent|metadata.reasoning_effort|metrics.pass_rate_pct|metrics.mean_rubric_pct|metrics.cost_mean_usd|metrics.cost_per_pass_usd|metrics.latency_p50_min|metrics.mean_input_tokens_m|metrics.timeouts', 'metric accessors changed');
  requireField(visible.includes('919 real-world Word (.docx) document-engineering tasks across 8 tracks and 6 modes.'), 'task scope changed');
  const all = tables(page);
  const [header, ...body] = all[0] ?? [];
  const names = header?.map(c => c.text) ?? [];
  const headings = names.join('|');
  requireField(all.length === 1 && (headings === HEAD || headings === TIMEOUTS_FIRST), 'table headings changed');
  const submitted = names.indexOf('Submitted');
  const timeouts = names.indexOf('Timeouts');
  const count = visible.match(/\b(\d+) entries · Updated\b/);
  requireField(count && body.length === Number(count[1]) && body.length === view.rows.length && body.length >= 3, 'incomplete result set');
  const ids = new Set<string>();
  const settings = new Set<string>();
  return body.map((cells, index) => {
    const row = view.rows[index];
    const r = cells.map(cell => cell.text);
    requireField(r.length === header.length && r[0] === String(index + 1) && row.rank === index + 1, 'row order changed');
    requireField(row.status === 'display' && row.leaderboard_id === 'f92fe69e-69e9-4371-8864-62d8fcc5f772', 'unexpected row source');
    requireField(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.id) && !ids.has(row.id), 'missing or repeated entry id');
    ids.add(row.id);
    const link = PREFIX + row.id;
    requireField(cells[1].html.includes('href="' + link + '"'), 'entry link mismatch');
    const [, model, harness, effort] = r;
    const meta = row.metadata;
    requireField(model && model !== '—' && model === meta.model && harness && harness !== '—' && harness === meta.agent && effort && effort === meta.reasoning_effort, 'identity mismatch');
    const key = JSON.stringify([model, harness, effort]);
    requireField(!settings.has(key), 'repeated model, harness and effort');
    settings.add(key);
    const date = row.created_at.match(/^\$D(\d{4}-\d{2}-\d{2})T/)?.[1];
    requireField(date && new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) === r[submitted], 'submission date mismatch');
    const m = row.metrics;
    const metrics: Record<string, number> = {};
    const setting = effort === '—' ? undefined : effort;
    const score = number(m.pass_rate_pct, 'pass rate');
    const count = r[4].match(/^(\d+\.\d)% \((\d+)\/919\)$/);
    requireField(meta.n_tasks === 919 && count && r[4] === m.pass_rate_display && Number(count[1]) === Number(score.toFixed(1)), 'pass rate mismatch');
    metrics.passed = number(Number(count[2]), 'tasks passed', 919);
    requireField(Math.abs(metrics.passed / 919 * 100 - score) <= 0.00501, 'pass count mismatch');
    metrics.rubric = number(m.mean_rubric_pct, 'mean rubric');
    requireField(r[5] === m.mean_rubric_display && r[5] === metrics.rubric.toFixed(2) + '%', 'rubric mismatch');
    const cost = number(m.cost_mean_usd, 'cost per task', Infinity);
    metrics.costPerPass = number(m.cost_per_pass_usd, 'cost per pass', Infinity);
    requireField(r[6] === '$' + cost.toFixed(2) && r[7] === '$' + metrics.costPerPass.toFixed(2), 'cost mismatch');
    requireField(m.cost_mean_display === '$' + r[6] && m.cost_per_pass_display === '$' + r[7], 'cost formatting changed');
    const latency = r[8].match(/^(\d+\.\d)m \/ (\d+\.\d)m$/);
    requireField(latency && r[8] === m.latency_display && Number(latency[1]) === m.latency_p50_min, 'latency mismatch');
    metrics.latencyP50 = number(m.latency_p50_min, 'median latency', Infinity);
    metrics.latencyP90 = number(Number(latency[2]), 'p90 latency', Infinity);
    requireField(metrics.latencyP90 >= metrics.latencyP50, 'invalid latency range');
    const tokens = r[9].match(/^(\d+\.\d+)M \((\d+\.\d+)%\)$/);
    requireField(tokens && r[9] === m.input_tokens_display && Number(tokens[1]) === m.mean_input_tokens_m, 'input token mismatch');
    metrics.inputTokensM = number(m.mean_input_tokens_m, 'input tokens', Infinity);
    metrics.cache = number(Number(tokens[2]), 'cache');
    metrics.timeouts = number(m.timeouts, 'timeouts', 919);
    requireField(Number.isInteger(metrics.timeouts) && String(metrics.timeouts) === r[timeouts], 'timeout mismatch');
    return { model, harness, ...(setting ? { setting } : {}), score, date, link: new URL(link, PAGE).href, cost, ...(Object.keys(metrics).length ? { metrics } : {}) };
  });
}

const board: Leaderboard = {
  benchmark: 'docx-bench',
  url: PAGE,
  feed: PAGE,
  terms: 'The author publishes this public leaderboard on Harbor Hub. The page gives no separate reuse license for scores.',
  reference: ['pi v1.7.0'],
  stats: {
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    rubric: { name: 'Mean rubric score', unit: '%', better: 'higher' },
    costPerPass: { name: 'Cost per pass', unit: 'usd', better: 'lower' },
    latencyP50: { name: 'Median latency', unit: 'minutes', better: 'lower' },
    latencyP90: { name: '90th percentile latency', unit: 'minutes', better: 'lower' },
    inputTokensM: { name: 'Mean input tokens', unit: 'millions' },
    cache: { name: 'Cached input share', unit: '%' },
    timeouts: { name: 'Timeouts', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return parseHarbor(await fetchText(PAGE));
  },
};
export default board;
