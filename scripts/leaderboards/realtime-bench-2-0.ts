// Realtime-Bench 1.5. The release starts with 15 tasks and the authors plan
// to add more. A changed task set needs a new review before comparing scores.
import { createHash } from 'node:crypto';
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { realtimeBundle, realtimeDate, realtimeEntries, realtimePage } from '../lib/boards/realtime-bundle.ts';
import { jsLiteral, tables, text } from '../lib/html.ts';
import { today } from '../lib/util.ts';

const page = realtimePage('1.5');
const domains = ['Work', 'Life', 'Play'] as const;
type Domain = typeof domains[number];
type Summary = { solved: number; total: number; latencyMean: number };
type Entry = {
  id: string; model: string; name: string; provider: string;
  overall: Summary; domains: Record<Domain, Summary>; tasks: Record<string, boolean>;
};

export const taskGroups: Record<Domain, string[]> = {
  Work: ['rt_cuewright_street_wash_at_the_door_a', 'rt_labelcrest_pickup_shift_rebook_a',
    'rt_nightbell_origin_backup_help_a', 'rt_skyfold_reverse_taxi_a', 'rt_rushvale_blind_playthrough_spoiler_a'],
  Life: ['rt_campfinch_fernbar_cue_split_a', 'rt_wrenfield_two_camp_openings_a', 'rt_hushgate_night_two_vents_a',
    'rt_hushgate_recover_workshop_exit_a', 'rt_tickmoor_offer_break_a'],
  Play: ['frozen_bubble_level50', 'pingus_jungle1', 'nibbles_level1_eat3', 'nibbles_level10_eat2', 'quadrapassel_difficulty5_clear3'],
};
const tasks = domains.flatMap(d => taskGroups[d]);
const launch = new Map([
  ['skydive', 'Skydive'], ['gpt-6.3-astra', 'GPT-6.3 Astra'], ['claude-opus-5.5', 'Claude Opus 5.5'],
  ['claude-fable-5.2', 'Claude Fable 5.2'], ['gemini-4-hydrogen', 'Gemini 4 Hydrogen'],
  ['gemini-4-carbon', 'Gemini 4 Carbon'], ['gemini-4-neon', 'Gemini 4 Neon'],
]);

function check(value: unknown, field: string): asserts value {
  if (!value) throw new Error('Realtime-Bench 1.5 changed ' + field);
}

// Check the public task catalog as well as each agent's matrix. A task can
// move between domains without changing the overall score or task count.
function checkCatalog(js: string) {
  const catalogs = [...js.matchAll(/([\w$]+)\s*=\s*(\[\s*\{id:"[^"\n]+",title:"[^\[\]]{1,40000}?\}\s*\])\s*,\s*[\w$]+\s*=\s*\{tasks:([\w$]+)\}/g)];
  check(catalogs.length === 1 && catalogs[0][1] === catalogs[0][3], 'task catalog binding');
  const list = jsLiteral<{ id: string; domain: string }[]>(catalogs[0][2], 0);
  check(list.length === tasks.length && domains.every(domain => taskGroups[domain].every(id =>
    list.some(t => t.id === id && t.domain === domain))), 'task catalog');
  return list;
}

function summarize(section: Summary, ids: string[], outcomes: Entry['tasks'], name: string) {
  check(section?.total === ids.length && section.solved === ids.filter(t => outcomes[t]).length &&
    Number.isFinite(section.latencyMean) && section.latencyMean > 0, name + ' totals or latency');
  return Number((100 * section.solved / section.total).toFixed(1));
}

// The 1.5 site still serves the old 2.0 link. Its default view now prints
// seven chart labels instead of the table. The last published table confirmed
// the agents, providers, release dates, rounded rates and latencies for this
// exact snapshot. Require a review before relying on a different chart alone.
const launchSnapshotSha256 = '5b2a119a560bad6a4ba432ba4d8b7189a3b188654286f3fed2a069b5062a4d00';

export function printedChart(html: string, js: string, data: Entry[]) {
  const plots = [...html.matchAll(/<svg\b[^>]*aria-label="Success rate versus average E2E Latency"[^>]*>([\s\S]*?)<\/svg>/g)];
  check(plots.length === 1 && /<button\b[^>]*aria-pressed="true"[^>]*>Overall<\/button>/.test(html), 'overall chart');
  const anchors = [...plots[0][1].matchAll(/<a\b[^>]*>/g)];
  check(anchors.length === data.length, 'chart roster');
  const points = new Map<string, string>();
  for (const [anchor] of anchors) {
    const ids = [...anchor.matchAll(/\sdata-entry="([^"]+)"/g)];
    const labels = [...anchor.matchAll(/\saria-label="([^"]+)"/g)];
    check(ids.length === 1 && labels.length === 1 && !points.has(ids[0][1]), 'chart identity');
    points.set(ids[0][1], labels[0][1]);
  }

  // Read the literal used by the release-date column, never a nearby date
  // from another list. Minification can rename both variables.
  const bindings = [...js.matchAll(/children:"Release date"\}[^;]{1,180}?\.map\(([\w$]+)=>\{[^;]{1,380}?,([\w$]+)=([\w$]+)\[\1\.model\];return [^;]{1,1400}?dateTime:\2\.date,children:\2\.date\}/g)];
  const maps = [...js.matchAll(/const ([\w$]+)=(\{skydive:\{date:.*?\}\})/g)];
  check(bindings.length === 1 && maps.length === 1 && bindings[0][3] === maps[0][1], 'release map binding');
  const releases = jsLiteral<Record<string, { date: string }>>(maps[0][2], 0);
  return data.map(e => {
    check(Number.isFinite(e.overall?.latencyMean) && e.overall?.total > 0, 'chart metrics');
    const label = e.name + (e.model === 'skydive' ? '' : ' (Turn-based agent)');
    const rate = (100 * e.overall.solved / e.overall.total).toFixed(2);
    const prefix = label + ': ' + rate + '% Success rate, ' + e.overall.latencyMean.toFixed(2) + 's; ';
    const value = points.get(e.id);
    check(value === prefix + 'totals only' || value === prefix + 'Pareto frontier; totals only', 'chart label');
    const released = releases[e.model]?.date;
    check(typeof released === 'string', 'release date');
    return [e.id, released] as const;
  });
}

async function read(retrieved: string, resolve: (name: string) => string | undefined) {
  const { html: pageHtml, js } = await realtimeBundle(page);
  const html = pageHtml.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const { date, data } = realtimeEntries<Entry>(js, '1.5', retrieved);
  const catalog = checkCatalog(js);
  // The HTML shell is shared even by the 50-task edition. Require the
  // publisher's explicit version alias as well as the displayed heading.
  const routes = [...js.matchAll(/const ([\w$]+)=[\w$]+\.get\("version"\);if\(\1==="1\.0"\)return"1\.0";if\(\1==="1\.5"\|\|\1==="2\.0"\)return"1\.5"/g)];
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  check(routes.length === 1 && headings.length === 1 && text(headings[0][1]) === 'Realtime-Bench 1.5 Leaderboard', 'edition');
  const updates = [...html.matchAll(/Updated (\d{4}-\d\d-\d\d)/g)];
  check(updates.length === 1 && updates[0][1] === date, 'update date');
  const published = tables(html);
  const tableCount = [...html.matchAll(/<table\b/gi)].length;
  check(tableCount === published.length && tableCount <= 1, 'published table count');
  const hasTable = tableCount === 1;
  const hasChart = html.includes('aria-label="Success rate versus average E2E Latency"');
  if (hasTable) {
    check(published[0][0]?.map(c => c.text).join('|') === '#|Agent|Success rate|E2E Latency|Release date' &&
      published[0].length === data.length + 1, 'published board');
  }
  check(hasChart || hasTable, 'missing board');
  const shown = hasChart ? printedChart(html, js, data) : [];
  if (!hasTable) {
    const snapshot = createHash('sha256').update(JSON.stringify([date, catalog, data, shown])).digest('hex');
    check(snapshot === launchSnapshotSha256, 'unreviewed chart snapshot');
  }
  const releases = new Map(shown);
  const ids = new Set<string>();
  const labels = new Set<string>();
  const outcomes: MeasureRow[] = [];
  const rows: LeaderboardRow[] = [];
  for (const e of data) {
    check(typeof e.id === 'string' && e.id === e.model && /^[a-z0-9][a-z0-9._-]+$/.test(e.id) &&
      typeof e.name === 'string' && e.name.trim() && typeof e.provider === 'string' && e.provider.trim() &&
      !ids.has(e.id) && !labels.has(e.name) && (!launch.has(e.id) || e.name === launch.get(e.id)), 'agent identity');
    ids.add(e.id);
    labels.add(e.name);
    check(e.tasks && Object.keys(e.tasks).length === tasks.length && tasks.every(id => typeof e.tasks[id] === 'boolean') &&
      e.domains && Object.keys(e.domains).length === domains.length, 'task outcomes or domains');
    const score = summarize(e.overall, tasks, e.tasks, 'overall');
    const metrics: Record<string, number> = {
      solved: e.overall.solved, total: e.overall.total, latency: e.overall.latencyMean,
    };
    for (const domain of domains) {
      const summary = e.domains[domain];
      const key = domain.toLowerCase();
      metrics[key] = summarize(summary, taskGroups[domain], e.tasks, domain);
      metrics[key + 'Solved'] = summary.solved;
      metrics[key + 'Total'] = summary.total;
      metrics[key + 'Latency'] = summary.latencyMean;
    }
    const streaming = e.model === 'skydive';
    const setting = streaming ? 'Streaming agent' : 'Turn-based agent';
    const label = streaming ? e.name : e.name + ' (Turn-based agent)';
    let released = releases.get(e.id);
    if (hasTable) {
      const visible = published[0].find(r => r[1]?.text === label);
      check(visible?.length === 5 && visible[1].attrs.title === label + ' · ' + e.provider &&
        visible[2].text === score.toFixed(1) + '%' && visible[3].text === e.overall.latencyMean.toFixed(2) + 's',
        'published agent, success rate or latency');
      check(!hasChart || released === visible[4].text, 'conflicting release dates');
      released = visible[4].text;
    }
    check(released && realtimeDate(released, '2000-01-01', date), 'reported release');
    const model = streaming ? undefined : resolve(e.name);
    outcomes.push({ label: e.name, setting, ...(model ? { model } : {}), values: tasks.map(t => Number(e.tasks[t])) });
    rows.push({ model: e.name, harness: setting, agentOrg: e.provider, reportedRelease: released, score, trials: 1, metrics });
  }
  check([...launch.keys()].every(id => ids.has(id)), 'launch roster');
  const table: MeasureTable = {
    source: page, retrieved, key: 'task-outcomes', title: 'Realtime-Bench 1.5 · Task outcomes',
    locator: 'Task and agent outcome matrix, updated ' + date + '.',
    condition: 'Each agent attempts each of the 15 tasks once. A one means the task passed. A zero means it failed.',
    columns: tasks.map(id => ({
      name: id.replace(/^rt_/, '').replaceAll('_', ' '), definition: 'Successful attempts on ' + id + ' out of one.',
      unit: 'runs', kind: 'score', better: 'higher',
    })),
    rows: outcomes,
  };
  return { rows, tables: { 'realtime-bench-2-0': [table] } };
}

const stats: Record<string, BoardStat> = {};
for (const domain of ['', ...domains]) {
  const key = (field: string) => domain ? domain.toLowerCase() + field : field.toLowerCase();
  const name = (label: string) => domain ? domain + ' · ' + label : label;
  stats[key('Solved')] = { name: name('Tasks solved'), unit: 'count', better: 'higher' };
  stats[key('Total')] = { name: name('Tasks attempted'), unit: 'count' };
  stats[key('Latency')] = { name: name('Mean time between actions'), unit: 'seconds', better: 'lower',
    note: 'The mean includes actions on failed tasks.' };
}

const board: Leaderboard = {
  // Keep the original catalog ID across the publisher’s rename.
  benchmark: 'realtime-bench-2-0', url: page,
  feed: 'https://realtimeagents.org/assets/index-<hash>.js (1.5 single-run outcomes, domain totals, latency and release dates)',
  terms: 'The authors publish the results in the public leaderboard bundle. The site allows automated reads of these paths.',
  headline: 'Success rate on the first 15 tasks, with one attempt per task. The board rounds percentages to one decimal place.',
  parts: Object.fromEntries(domains.map(name => [name.toLowerCase(), { name, group: 'Domain' }])),
  stats,
  harnesses: 'system', reference: ['Turn-based agent'],
  chart: {
    title: 'Success rate and time between actions',
    x: { key: 'latency', label: 'Mean time between actions', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Success rate', unit: '%', better: 'higher' },
  },
  async fetch() { return (await read(today(), () => undefined)).rows; },
  fetchWithTables(resolve, retrieved) { return read(retrieved, resolve); },
};
export default board;
