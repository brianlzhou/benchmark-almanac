// Only the public pages. The benchmark lists recordings, the model pages give the full
// rankings, and the home page also shows a second simulation setting. Never read /api/.
import { phailBoards, type PhailId } from '../../../src/lib/phail.ts';
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { jsonAfter, tables, text } from '../html.ts';
import { makeResolver } from '../models.ts';
import { bodyHooks, dataPath, fetchText, readJson } from '../util.ts';

const root = 'https://phail.ai';
type Protocol = typeof phailBoards[PhailId];
type Policy = { name: string; title?: string; label: string; page: string; baseline: boolean };
type Setup = { models: Policy[]; defaultTime: number; reliabilityUnit: string; speedUnit: string; worldQuery: object };
type Episode = { id: string; model: string };
type Result = LeaderboardRow & { link: string; metrics: Record<string, number> };
type Get = (url: string) => Promise<string>;

const speedUnit = (p: Protocol) => p.slug === 'pick-and-place-droid-v1.0' ? 'items/min' : 'tasks/min';
const modelPath = (name: string) => '/model/' + encodeURIComponent(name);
const boardPath = (p: Protocol) => '/benchmark/' + p.slug;

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('PhAIL: ' + why);
}

// The config lists models across the whole site, including a human reference.
// Count recordings only to check coverage. The experimenters compute the scores.
export function phailRoster(p: Protocol, html: string) {
  const config = jsonAfter<Setup>(html, 'window.PHAIL_BENCHMARK = ');
  check(config.defaultTime === p.seconds && config.reliabilityUnit === p.unit &&
    config.speedUnit === speedUnit(p) && Object.keys(config.worldQuery).length === 0, 'changed scoring rule or clock');
  const replay = html.match(/<positronic-replay\b[^>]*data-benchmark="([^"]+)"[^>]*>\s*<script type="application\/json">/);
  check(replay && replay[1] === p.slug, 'wrong episode list');
  const { rows } = jsonAfter<{ rows: Episode[] }>(html, replay[0]);
  const ids = new Set<string>();
  const counts = new Map<string, number>();
  for (const { id, model } of rows) {
    check(typeof id === 'string' && id && !ids.has(id), 'missing or repeated recording');
    ids.add(id);
    counts.set(model, (counts.get(model) ?? 0) + 1);
  }
  const policies = new Map<string, { name: string; title?: string; runs: number }>();
  const names = new Set<string>();
  for (const { name, title, label, page, baseline } of config.models) {
    check(name && label && !names.has(name) && baseline === (name === 'Human operator'), 'invalid model or reference');
    names.add(name);
    const runs = counts.get(name);
    counts.delete(name);
    if (!runs || baseline) continue;
    check(!policies.has(label) && !/[\/\\?#]/.test(name) && !/^\.{1,2}$/.test(name) &&
      page === modelPath(name) + '?benchmark=' + p.slug, 'unexpected policy link or duplicate label');
    policies.set(label, { name, title, runs });
  }
  check(counts.size === 0 && policies.size, 'recordings and roster disagree');
  return policies;
}

function modelTable(name: string, html: string) {
  check(text(html.match(/<h1 class="model-name">([\s\S]*?)<\/h1>/)?.[1] ?? '') === name, 'wrong model page');
  const markup = html.match(/<table\b[^>]*class="[^"]*\bmodel-board\b[^"]*"[^>]*>[\s\S]*?<\/table>/)?.[0] ?? '';
  const [table] = tables(markup);
  check(table?.[0]?.map(c => c.text).join('|') === '#|Benchmark|Reliability|Speed|Runs', 'changed model columns');
  const results = new Map<string, string[]>();
  for (const row of table.slice(1)) {
    const path = row[1]?.html.match(/href="(\/benchmark\/[^"]+)"/)?.[1];
    check(path && row.length === 5 && !results.has(path), 'missing or duplicate benchmark link');
    results.set(path, row.map(c => c.text));
  }
  return { markup, results };
}

function rankRange(value: string, total: number) {
  const rank = /^(\d+)(?:–(\d+))?$/.exec(value);
  check(rank, 'unrecognized rank');
  const low = Number(rank[1]), high = Number(rank[2] ?? rank[1]);
  check(1 <= low && low <= high && high <= total, 'rank outside roster');
  return [low, high];
}

function measure(cell: string, p: Protocol, unit: string) {
  const m = /^(\d+(?:\.\d+)?) (?:±|&plusmn;) (\d+(?:\.\d+)?) @(\d+)([ms]) (.+)$/.exec(cell);
  check(m && +m[3] * (m[4] === 'm' ? 60 : 1) === p.seconds && m[5] === unit, 'changed measurement or time limit');
  check(Number.isFinite(+m[1]) && Number.isFinite(+m[2]) && (!unit.startsWith('%') || +m[1] <= 100), 'invalid value');
  return [+m[1], +m[2]];
}

function policyRow(p: Protocol, label: string, link: string, cells: string[] | undefined, runs: number, total: number): Result {
  check(cells && /^\d+$/.test(cells[4]) && +cells[4] === runs, 'missing result or recording count mismatch for ' + label);
  const rank = /^(.+) of (\d+)$/.exec(cells[0]);
  check(rank && +rank[2] === total, 'incomplete model roster');
  const [rankLow, rankHigh] = rankRange(rank[1], total);
  const [score, scoreMargin] = measure(cells[2], p, p.unit);
  const [speed, speedMargin] = measure(cells[3], p, speedUnit(p));
  return { model: label, link, trials: runs, score, metrics: { rankLow, rankHigh, scoreMargin, speed, speedMargin, episodes: runs } };
}

// The ninth entry is printed in the Full board link. The rest appear only on
// individual policy pages, which always use the default (running) clock.
export function checkPhailHome(p: Protocol, html: string, rows: Result[], roster?: ReturnType<typeof phailRoster>) {
  const start = html.indexOf('id="b-' + p.slug + '"');
  const end = html.indexOf('</section>', start);
  check(start >= 0 && end > start, 'benchmark missing from home page');
  const section = html.slice(start, end);
  const boundary = section.indexOf('id="b-' + p.slug + '-free" data-world="free"');
  if (p.simulation) check(boundary > 0 && section.slice(0, boundary).includes('data-world="charged"'), 'missing clock switch');
  const byLabel = new Map(rows.map(row => [row.model, row]));
  function verify(list: string, free: boolean) {
    const seen = new Set<string>();
    for (const [block] of list.matchAll(/<(li|div) class="rank-row\b[^"]*"[^>]*>[\s\S]*?<\/\1>/g)) {
      if (block.includes('rank-row--ref')) continue;
      const value = (key: string) => text(block.split('class="' + key + '">')[1]?.split('</span>')[0] ?? '');
      const label = value('model-name');
      const row = byLabel.get(label);
      check(row && !seen.has(label), 'unmatched or repeated home entry ' + label);
      const href = block.match(/href="([^"]+)"/)?.[1];
      if (href) check(root + href === row.link + '?benchmark=' + p.slug, 'wrong home model link');
      else {
        // The preview omits the link. DROID displays NVIDIA GR00T N1.7, but the
        // policy page uses NVIDIA GR00T. Only the benchmark roster ties them together.
        const maker = value('model-maker');
        const title = maker + ' ' + label;
        const policy = roster?.get(label);
        const name = policy?.name ?? title;
        check(block.includes('rank-row--fade') && maker && row.link === root + modelPath(name) &&
          (name === title || (policy?.title === title && name.startsWith(maker + ' ') && title.startsWith(name + ' '))),
          'wrong preview model');
      }
      seen.add(label);
      const [lo, hi] = rankRange(value('rank'), rows.length);
      const [score, speed] = ['score-value', 'speed-value'].map(key => {
        const raw = value(key);
        check(/^\d+(?:\.\d+)?$/.test(raw) && Number.isFinite(+raw), 'missing ' + key);
        return +raw;
      });
      check(score <= 100, 'invalid home score');
      if (free) {
        Object.assign(row.metrics, { freeScore: score, freeSpeed: speed, freeRankLow: lo, freeRankHigh: hi });
      } else {
        const { rankLow, rankHigh, speed: actual } = row.metrics;
        check(score === row.score && speed === actual && lo === rankLow && hi === rankHigh, 'home and policy disagree for ' + label);
      }
    }
    check(seen.size >= Math.min(rows.length, 9), 'incomplete home list');
  }
  verify(p.simulation ? section.slice(0, boundary) : section, false);
  if (p.simulation) verify(section.slice(boundary), true);
}

type Stored = [string, string, unknown, unknown, number, unknown, unknown, unknown, Record<string, number>?,
  { link?: string; low?: number; high?: number }?];

// Check identities even on small boards. Old DROID snapshots have exact asymmetric
// endpoints. A rounded ± half-width cannot reconstruct them. Keep those endpoints
// only while the published run count and both measurements still identify that row.
export function preservePhail(id: PhailId, rows: Result[], previous: Stored[], resolve: (label: string) => string | undefined) {
  for (const [board, model, , , score, , , , m, info] of previous) {
    if (board !== id) continue;
    const row = rows.find(r => info?.link ? r.link === info.link : r.model === model || resolve(r.model) === model);
    check(row, 'review missing policy ' + model);
    if (id !== 'phail-droid-everyday' || m?.ciLow == null || row.score !== score ||
        row.trials !== m.episodes || row.metrics.speed !== m.speed) continue;
    const { ciLow, ciHigh, speedLow, speedHigh } = m;
    check(ciLow === info?.low && ciHigh === info?.high &&
      ciLow <= score && score <= ciHigh && speedLow <= m.speed && m.speed <= speedHigh, 'invalid prior bounds');
    // The public bounds and margins were rounded independently to 0.1 points and 0.01 tasks/min.
    if (Math.abs((ciHigh - ciLow) / 2 - row.metrics.scoreMargin) > 0.100001 ||
        Math.abs((speedHigh - speedLow) / 2 - row.metrics.speedMargin) > 0.010001) continue;
    Object.assign(row.metrics, { ciLow, ciHigh, speedLow, speedHigh });
    row.low = ciLow;
    row.high = ciHigh;
  }
}

// Share only the small model tables between boards in one sync. A retry of the
// same board starts a fresh snapshot, including after a failed attempt.
export function phailReader(get: Get) {
  let home: string | undefined;
  const visited = new Set<PhailId>();
  const pages = new Map<string, ReturnType<typeof modelTable>>();
  return async (id: PhailId) => {
    if (visited.has(id)) {
      pages.clear();
      visited.clear();
      home = undefined;
    }
    visited.add(id);
    const p = phailBoards[id];
    const board = await get(root + boardPath(p));
    const roster = phailRoster(p, board);
    const results: Result[] = [];
    for (const [label, { name, runs }] of roster) {
      const link = root + modelPath(name);
      let page = pages.get(link);
      if (page) {
        // Each board has its own field watch, including on a shared read.
        for (const hook of bodyHooks) hook(link, page.markup);
      } else {
        page = modelTable(name, await get(link));
        pages.set(link, page);
      }
      const cells = page.results.get(boardPath(p));
      const row = policyRow(p, label, link, cells, runs, roster.size);
      if (p.simulation && name === 'OpenAI GPT-6 Astra') {
        check(board.includes('OpenAI GPT-6 Astra: medium reasoning effort'), 'review GPT-6 Astra effort');
        row.setting = 'medium';
      }
      results.push(row);
    }
    home ??= await get(root + '/');
    checkPhailHome(p, home, results, roster);
    return results;
  };
}

const read = phailReader(url => fetchText(url, { redirect: 'error' }));

export function phailBoard(id: PhailId): Leaderboard {
  const p = phailBoards[id];
  const url = root + boardPath(p);
  const unit = speedUnit(p);
  const margin = 'Half the 95% range published by PhAIL.';
  const free = 'The simulator pauses during inference. PhAIL shows these results for the policies on its home page.';
  return {
    benchmark: id, url, feed: url,
    // PhAIL links this policy's DROID weights. The unqualified name elsewhere is the base model.
    aliases: { 'Cosmos3 Nano': 'cosmos3-nano-policy-droid' },
    terms: 'Public PhAIL benchmark, model and home pages. The reader skips the API excluded in robots.txt.',
    chart: {
      title: 'Reliability vs. speed at ' + p.seconds + (p.simulation ? ' simulated seconds' : ' seconds'),
      x: { key: 'speed', label: 'Speed', unit, better: 'higher' },
      y: { key: 'score', label: 'Reliability', unit: '%', better: 'higher' },
      note: p.simulation ? 'The simulated clock runs during inference. Speed counts successful tasks per simulated minute.' :
        'Speed counts only successful completions within the time limit.',
    },
    stats: {
      episodes: { name: 'Episodes', unit: 'count' },
      scoreMargin: { name: 'Reliability ± (points)', unit: 'score', note: margin },
      speedMargin: { name: 'Speed ± (' + unit + ')', unit: 'score', note: margin },
      ...(p.simulation ? {
        freeScore: { name: 'Reliability · Thinking is free', unit: '%', better: 'higher', note: free },
        freeSpeed: { name: 'Speed · Thinking is free (tasks/min)', unit: 'score', better: 'higher', note: free },
      } : {}),
    },
    async fetch() {
      const rows = await read(id);
      const old = readJson<{ rows: Stored[]; others: Stored[] }>(dataPath('scores', 'rows', 'p.json'));
      const resolve = makeResolver();
      preservePhail(id, rows, old.rows.concat(old.others ?? []), label => resolve(label)?.id);
      return rows;
    },
  };
}
