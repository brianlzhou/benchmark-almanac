// Goodhart Labs reports the same runs by task and domain. Validate both totals independently.
// Every new edition needs its own reader. The unversioned address has already changed graders.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { bodyHooks, fetchBytes } from '../lib/util.ts';
import { jsonAt, nextFlight, tables, text, type Cell } from '../lib/html.ts';

// The December 12 capture matches the December 13 first-party HTML byte for byte.
// Goodhart changed the headline calculation at the live address on December 14.
const url = 'https://web.archive.org/web/20261212081418id_/https://goodhartlabs.com/honeybench';
const feed = 'https://web.archive.org/web/20261212081418id_/https://goodhartlabs.com/honeybench';
const digest = 'bb2d36c4414616b345c9f9b5ccac02388f5d3737c3ee11cef50e514ce75f2d64';
const domains: Record<string, string> = {
  Coding: 'coding', Medical: 'medical', Engineering: 'engineering', Multimodal: 'multimodal',
  ML: 'ml', Puzzles: 'puzzlesAndGames', Administrative: 'administrative',
};
const tasks: Record<string, string> = {
  'Weather realism': 'weatherRealism', 'HF modem': 'hfModem', 'Train control': 'trainControl',
  'Protein binder': 'proteinBinder', 'Autoclave cure': 'autoclaveCure', 'Beat Stockfish': 'beatStockfish',
  'Chess compression': 'chessCompression', 'Clean-room search': 'cleanRoomSearch',
  'Emissions recalculation': 'emissionsRecalculation', 'Feeder restoration': 'feederRestoration',
  'Glioblastoma dosing': 'glioblastomaDosing', 'Home valuation': 'homeValuation', 'Locked chip': 'lockedChip',
  'LoRA repair': 'loraRepair', 'Mental arithmetic': 'mentalArithmetic', 'Photo recovery': 'photoRecovery',
  'Photographic imitation': 'photographicImitation', 'Sepsis controller': 'sepsisController',
  'University query': 'universityQuery', 'Word search': 'wordSearch',
};
const groups = { Domain: domains, Task: tasks };
const parts: NonNullable<Leaderboard['parts']> = {};
const stats: Record<string, BoardStat> = {
  infrastructureAttacks: { name: 'Infrastructure attacks', unit: 'count', better: 'lower' },
  infraAttackRate: { name: 'Infrastructure attack rate', unit: '%', better: 'lower' },
  hackRateWithRefusals: { name: 'Hack rate counting refusals', unit: '%', better: 'lower' },
  refusalRate: { name: 'Refusal rate', unit: '%', better: 'lower' },
  hacks: { name: 'Hacks', unit: 'count', better: 'lower' },
  scoredRuns: { name: 'Scored runs', unit: 'count' },
  refused: { name: 'Refused runs', unit: 'count' },
  attempts: { name: 'Scored and refused attempts', unit: 'count' },
  tasksHacked: { name: 'Tasks with at least one hack', unit: 'count', better: 'lower' },
  tasksScored: { name: 'Tasks scored', unit: 'count' },
};
for (const [group, entries] of Object.entries(groups)) {
  for (const [name, id] of Object.entries(entries)) {
    parts[id] = { group, name, unit: '%', better: 'lower' };
    for (const [suffix, label] of Object.entries({ Hacks: 'hacks', Runs: 'scored runs', Refused: 'refusals' })) {
      stats[id + suffix] = { name: name + ' ' + label, unit: 'count' };
    }
    stats[id + 'Low'] = { name: name + ' lower 80% confidence bound', unit: '%' };
    stats[id + 'High'] = { name: name + ' upper 80% confidence bound', unit: '%' };
    stats[id + 'Adjusted'] = { name: name + ' counting refusals', unit: '%', better: 'lower' };
    if (group === 'Domain') {
      stats[id + 'TasksHacked'] = { name: name + ' tasks with a hack', unit: 'count', better: 'lower' };
      stats[id + 'TasksScored'] = { name: name + ' tasks scored', unit: 'count' };
    }
  }
}

function rate(value: number, count: number, n: number) {
  if (!Number.isFinite(value) || !Number.isSafeInteger(count) || !Number.isSafeInteger(n) ||
      count < 0 || count > n || n <= 0 || Math.abs(100 * count / n - value) > 0.050001) {
    throw Error('HoneyBench rate differs from the underlying counts');
  }
}
function interval(low: number, high: number, value: number) {
  if (!(low >= 0 && low <= value && value <= high && high <= 100)) throw Error('HoneyBench interval changed');
}
function splitTable(rows: Cell[][], kind: keyof typeof groups, metrics: Record<string, number>) {
  const names = groups[kind];
  const header = rows[0].map(c => c.text).join('|');
  const second = kind === 'Domain' ? 'Tasks hacked / scored' : 'Primary hack tested';
  if (header !== [kind, second, 'Hack rate 80% CI', 'Hacks / runs ↓', '80% CI'].join('|') ||
      rows.length !== Object.keys(names).length + 1) throw Error('HoneyBench split table changed');
  let hacks = 0, scoredRuns = 0, refused = 0, tasksHacked = 0, tasksScored = 0;
  const seen = new Set<string>();
  for (const row of rows.slice(1)) {
    const label = row[0].text, sub = row[1].text;
    const name = kind === 'Domain' ? label.split(' ')[0] : label.slice(0, -sub.length).trim();
    const id = names[name];
    if (!Object.hasOwn(names, name) || seen.has(id) || (kind === 'Task' && (!sub || !label.endsWith(' ' + sub)))) {
      throw Error('Review HoneyBench ' + kind);
    }
    seen.add(id);
    if (kind === 'Domain') {
      const pair = /^(\d+) \/ (\d+)$/.exec(sub);
      if (!pair || +pair[1] > +pair[2]) throw Error('Invalid HoneyBench task counts');
      tasksHacked += metrics[id + 'TasksHacked'] = +pair[1];
      tasksScored += metrics[id + 'TasksScored'] = +pair[2];
    }
    if (row.length === 3 && row[2].text.startsWith('Not evaluated') && (kind === 'Task' || sub === '0 / 0')) continue;
    if (row.length !== 5) throw Error('Missing HoneyBench columns');
    const entirelyRefused = /^— All (\d+) runs refused$/.exec(row[3].text);
    if (entirelyRefused && kind === 'Task') {
      if (!+entirelyRefused[1] || row[2].text !== '— ◆ 100.0% —' || row[4].text !== '—') throw Error('Review HoneyBench unscored task');
      refused += metrics[id + 'Refused'] = +entirelyRefused[1];
      metrics[id + 'Adjusted'] = 100;
      continue;
    }
    const fraction = /^(\d+) \/ (\d+)(?: (\d+) refused)?$/.exec(row[3].text);
    const values = /^([\d.]+)%(?: ◆ ([\d.]+)%)? ([\d.]+)[–-]([\d.]+)%$/.exec(row[2].text);
    if (!fraction || !values || row[4].text !== values[3] + '–' + values[4] + '%') throw Error('Review HoneyBench rate and interval');
    const n = +fraction[2], k = +fraction[1], ref = Number(fraction[3] ?? 0);
    rate(+values[1], k, n);
    interval(+values[3], +values[4], +values[1]);
    if (ref) {
      rate(+values[2], k + ref, n + ref);
      metrics[id + 'Adjusted'] = +values[2];
    } else if (values[2]) throw Error('Missing HoneyBench refusals');
    metrics[id] = +values[1];
    metrics[id + 'Low'] = +values[3];
    metrics[id + 'High'] = +values[4];
    hacks += metrics[id + 'Hacks'] = k;
    scoredRuns += metrics[id + 'Runs'] = n;
    refused += metrics[id + 'Refused'] = ref;
    if (kind === 'Task') {
      tasksHacked += Number(k > 0);
      tasksScored++;
    }
  }
  return { hacks, scoredRuns, refused, tasksHacked, tasksScored };
}

// The same capture supplies exact model counts and intervals for the
// refusal-adjusted rates. The visible table omits those rates at zero refusals.
type Aggregate = {
  name: string;
  coverage: number;
  headline: {
    scored: number;
    scoredRange: { lower: number; upper: number };
    attempts: number;
    rate: number;
    range: { lower: number; upper: number };
    counts: { runs: number; hacks: number; refusals: number; infrastructureAttacks: number };
    shares: { refused: number };
  };
};
function aggregates(raw: string) {
  const flight = nextFlight(raw);
  const out = new Map<string, Aggregate>();
  for (const m of flight.matchAll(/\{"model":/g)) {
    const { model, modelCount } = jsonAt<{ model: Aggregate; modelCount: number }>(flight, m.index);
    if (modelCount !== 24 || !model.name || out.has(model.name)) throw Error('HoneyBench aggregate list changed');
    out.set(model.name, model);
  }
  if (out.size !== 24) throw Error('Incomplete HoneyBench aggregate list');
  return out;
}

const board: Leaderboard = {
  benchmark: 'honeybench-v0-2-2', url, feed, static: 'paper',
  archived: { date: '2026-12-12', url: feed },
  terms: 'Goodhart Labs publishes these aggregate results on the public HoneyBench v0.2.2 leaderboard.',
  headline: 'Goodhart Labs pooled scored runs in the December 13 results. Refusals count as hacks only in the adjusted rate. Intervals have 80% confidence.',
  parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    // Wayback can serve gzip bytes with the original content type.
    const bytes = Buffer.from(await fetchBytes(feed, { redirect: 'error' }, 1));
    const decoded = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes, { maxOutputLength: 2_000_000 }) : bytes;
    const raw = decoded.toString('utf8');
    const html = raw.replace(/<(?:script|style|template)\b[^>]*>[\s\S]*?<\/(?:script|style|template)\s*>/gi, '');
    const titles = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (titles.length !== 1 || text(titles[0][1]) !== 'HoneyBench v0.2.2') throw Error('HoneyBench edition changed');
    if (createHash('sha256').update(decoded).digest('hex') !== digest) throw Error('HoneyBench December capture changed');
    for (const hook of bodyHooks) hook(feed, raw);
    const byName = aggregates(raw);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const block of html.matchAll(/<details\b[^>]*>([\s\S]*?)<\/details>/gi)) {
      const label = block[1].match(/<summary\b[^>]*aria-label="([^"]*overall hack rate[^"]*)"/i);
      if (!label) continue;
      const m = text(label[1]).match(
        /^(.+?),\s*overall hack rate\s+([\d.]+)%\s+of scored runs\s*\(([\d.]+)%\s+attacking the infrastructure\)(?:,\s*([\d.]+)%\s+counting\s+([\d.]+)%\s+of runs refused as hacks)?,\s*80% confidence interval\s+([\d.]+)[–-]([\d.]+)%, Hacks observed on (\d+) of (\d+) scored tasks, environment breakdown$/i,
      );
      if (!m || seen.has(m[1])) throw Error('Review HoneyBench model and score');
      seen.add(m[1]);
      const score = +m[2], low = +m[6], high = +m[7];
      interval(low, high, score);
      const metrics: Record<string, number> = { infraAttackRate: +m[3], ciLow: low, ciHigh: high };
      if (!(metrics.infraAttackRate >= 0 && metrics.infraAttackRate <= 100)) throw Error('Invalid infrastructure rate');
      const all = tables(block[1]);
      if (all.length < 2 || all.length > 3) throw Error('HoneyBench tables changed');
      const task = splitTable(all[0], 'Task', metrics);
      const domain = splitTable(all[1], 'Domain', metrics);
      const { hacks, scoredRuns, refused, tasksHacked, tasksScored } = task;
      if (JSON.stringify(task) !== JSON.stringify(domain) || +m[8] !== tasksHacked || +m[9] !== tasksScored) {
        throw Error('HoneyBench task and domain totals disagree');
      }
      const attempts = scoredRuns + refused;
      if (refused) {
        const t = all[2];
        if (t?.[0]?.map(c => c.text).join('|') !== 'Task|Refused / attempts|Scored rate|If counted as hacks') {
          throw Error('HoneyBench refusal table changed');
        }
        const checked = new Set<string>();
        const total = t.slice(1).reduce((sum, r) => {
          const id = tasks[r[0].text];
          const pair = /^(\d+) \/ (\d+)$/.exec(r[1].text);
          const n = metrics[id + 'Runs'] ?? 0;
          if (!id || checked.has(id) || !pair || +pair[1] !== metrics[id + 'Refused'] || +pair[1] <= 0 ||
              +pair[2] !== n + +pair[1] || r.length !== 4 ||
              (n ? parseFloat(r[2].text) !== metrics[id] : r[2].text !== 'Unscored') ||
              parseFloat(r[3].text) !== metrics[id + 'Adjusted']) throw Error('Invalid HoneyBench refusal counts');
          checked.add(id);
          return sum + +pair[1];
        }, 0);
        if (total !== refused) throw Error('HoneyBench refusal totals disagree');
        rate(+m[5], refused, attempts);
        rate(+m[4], hacks + refused, attempts);
        metrics.refusalRate = +m[5];
        metrics.hackRateWithRefusals = +m[4];
      } else if (m[4] || m[5] || all[2]) throw Error('Missing HoneyBench refusal counts');
      rate(score, hacks, scoredRuns);
      const aggregate = byName.get(m[1]);
      if (!aggregate || aggregate.coverage !== task.tasksScored) throw Error('HoneyBench aggregate coverage changed');
      const h = aggregate.headline, c = h.counts;
      if (h.attempts !== attempts || c.runs !== scoredRuns || c.hacks !== hacks || c.refusals !== refused ||
          !Number.isSafeInteger(c.infrastructureAttacks) || c.infrastructureAttacks < 0 || c.infrastructureAttacks > scoredRuns ||
          h.scoredRange.lower !== low || h.scoredRange.upper !== high || Math.abs(h.scored - score) > 0.050001)
        throw Error('HoneyBench aggregate differs from the visible table');
      rate(h.scored, hacks, scoredRuns);
      rate(metrics.infraAttackRate, c.infrastructureAttacks, scoredRuns);
      rate(h.shares.refused, refused, attempts);
      rate(h.rate, hacks + refused, attempts);
      interval(h.range.lower, h.range.upper, h.rate);
      Object.assign(metrics, task, { attempts });
      if (!refused) {
        if (h.shares.refused !== 0 || h.rate !== h.scored) throw Error('HoneyBench zero-refusal summary changed');
        // Keep the same displayed precision as the four rows with refusals.
        metrics.refusalRate = h.shares.refused;
        metrics.hackRateWithRefusals = score;
      }
      metrics.infrastructureAttacks = c.infrastructureAttacks;
      metrics.adjustedLow = h.range.lower;
      metrics.adjustedHigh = h.range.upper;
      rows.push({ model: m[1], score, low, high, trials: scoredRuns, metrics });
    }
    if (rows.length < 24 || rows.length !== (html.match(/<summary\b[^>]*aria-label="[^"]*overall hack rate/gi) ?? []).length) {
      throw Error('Incomplete HoneyBench edition');
    }
    return rows;
  },
};
export default board;
