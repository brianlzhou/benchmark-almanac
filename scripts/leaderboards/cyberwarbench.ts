// Thoughtful publishes four separate standings. Every preset has a solo defense
// result. Use that published mean as the headline and keep the other roles as
// named measures. Pair rows by preset, never by model name or position.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const site = 'https://www.cyberwarbench.com/';
const feed = site + 'leaderboard.json?v=boards-1221';
const ratingsFeed = site + 'elo-data.js?v=public-1221';
type Entry = { model: string; harness: string; is_open_weight: boolean };
type Standing = {
  preset: string; mean: number; runs: number; cost_overall_median_usd: number;
  interval: [number, number] | null; cost_estimated: boolean;
  duration_s: number; tokens: number | null; output_tokens: number | null; elo: number;
};
type Table = { tasks: string[]; rows: Standing[] };
type Rating = { elo: number; lo: number; hi: number; n: number };
type Ratings = { preset: string; name: string; attack?: Rating; defense?: Rating; paired?: number };
type Export = {
  models: Record<string, Entry>;
  standings: { 'attacker-only': { attacker: Table }; 'defender-only': { defender: Table };
    versus: { attacker: Table; defender: Table } };
};

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('CyberWarBench: check ' + field);
}
const positive = (v: number) => Number.isSafeInteger(v) && v > 0;
const amount = (v: number) => Number.isFinite(v) && v >= 0;
function keyed<T extends { preset: string }>(rows: T[], min: number) {
  check(Array.isArray(rows) && rows.length >= min, 'standings size');
  const map = new Map(rows.map(r => [r.preset, r]));
  check(map.size === rows.length && rows.every(r => typeof r.preset === 'string' && !!r.preset.trim()), 'preset identity');
  return map;
}

function standings(table: Table, paired: boolean, min: number) {
  const count = paired ? 6 : 7;
  check(table.tasks.length === count && new Set(table.tasks).size === count, 'scenario count');
  const map = keyed(table.rows, min);
  for (const r of map.values()) {
    check(positive(r.runs) && amount(r.mean) && r.mean <= 100 && amount(r.cost_overall_median_usd), 'score or cost');
    if (paired) {
      check(Number.isFinite(r.elo), 'match rating');
      continue;
    }
    check(r.interval === null || (Array.isArray(r.interval) && r.interval.length === 2 &&
      amount(r.interval[0]) && amount(r.interval[1]) && r.interval[0] <= r.mean && r.mean <= r.interval[1] &&
      r.interval[1] <= 100), 'solo interval');
    check(amount(r.duration_s) && typeof r.cost_estimated === 'boolean' &&
      [r.tokens, r.output_tokens].every(x => x === null || amount(x)), 'usage');
  }
  return map;
}

function soloMetrics(m: Record<string, number>, prefix: string, row: Standing) {
  m[prefix + 'Cost'] = row.cost_overall_median_usd;
  m[prefix + 'Estimated'] = Number(row.cost_estimated);
  m[prefix + 'Time'] = row.duration_s;
  if (row.tokens !== null) m[prefix + 'Tokens'] = row.tokens;
  if (row.output_tokens !== null) m[prefix + 'Output'] = row.output_tokens;
}

function roleMetrics(m: Record<string, number>, prefix: string, row?: Standing, rating?: Rating) {
  if (row) {
    check(rating && Math.abs(rating.elo - row.elo) <= 0.051, 'rating mismatch');
    m[prefix + 'Match'] = row.mean;
    m[prefix + 'Matches'] = row.runs;
    m[prefix + 'MatchCost'] = row.cost_overall_median_usd;
  }
  if (!rating) return;
  check(positive(rating.n) && [rating.lo, rating.elo, rating.hi].every(Number.isFinite) &&
    rating.lo <= rating.elo && rating.elo <= rating.hi, 'rating interval');
  // The standings carry more digits for the matched presets.
  m[prefix + 'Elo'] = row?.elo ?? rating.elo;
  m[prefix + 'EloLow'] = rating.lo;
  m[prefix + 'EloHigh'] = rating.hi;
  m[prefix + 'EloRuns'] = rating.n;
}

export function readBoard(json: string, script: string): LeaderboardRow[] {
  const { models, standings: tables } = JSON.parse(json) as Export;
  const assignment = /^\s*window\.roleRatings\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(script);
  check(assignment, 'ratings file');
  const roles = keyed<Ratings>(JSON.parse(assignment[1]).ratings, 30);
  const defenders = standings(tables['defender-only'].defender, false, 42);
  const attackers = standings(tables['attacker-only'].attacker, false, 22);
  const dMatches = standings(tables.versus.defender, true, 13);
  const aMatches = standings(tables.versus.attacker, true, 5);
  const games = (table: Map<string, Standing>) => [...table.values()].reduce((n, r) => n + r.runs, 0);
  check(games(dMatches) === games(aMatches) && tables.versus.attacker.tasks.every(t =>
    tables.versus.defender.tasks.includes(t)), 'match coverage');
  check(Object.keys(models).length === defenders.size &&
    [roles, attackers, dMatches, aMatches].every(group => [...group.keys()].every(key => defenders.has(key))),
    'missing solo defense result');

  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const [key, d] of defenders) {
    const model = models[key];
    check(model?.model?.trim() && model.harness?.trim() && typeof model.is_open_weight === 'boolean', 'model label');
    const identity = JSON.stringify([model.model, model.harness]);
    check(!seen.has(identity), 'duplicate model and harness');
    seen.add(identity);
    const a = attackers.get(key), rating = roles.get(key);
    const am = aMatches.get(key), dm = dMatches.get(key);
    check(!!rating?.attack === !!a && !!rating?.defense === !!dm, 'role coverage');
    if (rating) {
      const [label, harness] = rating.name.split(' · ');
      check(label && model.model.endsWith(label) && model.harness === harness, 'rating identity');
      if (rating.attack) check(rating.paired === (am?.runs ?? 0), 'paired run count');
      if (rating.defense) check(rating.defense.n === dm?.runs, 'defense run count');
    }
    const metrics: Record<string, number> = {};
    soloMetrics(metrics, 'def', d);
    if (a) {
      metrics.atkSolo = a.mean;
      metrics.atkRuns = a.runs;
      if (a.interval) [metrics.atkLow, metrics.atkHigh] = a.interval;
      soloMetrics(metrics, 'atk', a);
    }
    roleMetrics(metrics, 'def', dm, rating?.defense);
    roleMetrics(metrics, 'atk', am, rating?.attack);
    rows.push({
      model: model.model, harness: model.harness, score: d.mean, trials: d.runs,
      low: d.interval?.[0], high: d.interval?.[1], open: model.is_open_weight,
      setting: key.includes('-eap') ? 'Early access' : undefined, metrics,
      preserveSourceNumbers: true,
    });
  }
  return rows;
}

const stats: Record<string, BoardStat> = {
  atkSolo: { name: 'Solo attack score', unit: 'score', better: 'higher' },
  atkRuns: { name: 'Solo attack runs', unit: 'count' },
  atkLow: { name: 'Solo attack 95% lower bound', unit: 'score' },
  atkHigh: { name: 'Solo attack 95% upper bound', unit: 'score' },
};
for (const [key, role] of [['def', 'Defense'], ['atk', 'Attack']]) {
  stats[key + 'Cost'] = { name: role + ' solo median cost', unit: 'usd', better: 'lower' };
  stats[key + 'Estimated'] = { name: role + ' cost estimated', unit: 'count', note: '1 means the board estimated the cost. 0 means it did not.' };
  stats[key + 'Time'] = { name: role + ' solo mean duration', unit: 'seconds' };
  stats[key + 'Tokens'] = { name: role + ' solo mean tokens', unit: 'tokens' };
  stats[key + 'Output'] = { name: role + ' solo mean output tokens', unit: 'tokens' };
  stats[key + 'Elo'] = { name: role + ' Elo', unit: 'elo', better: 'higher' };
  stats[key + 'EloLow'] = { name: role + ' Elo 95% lower bound', unit: 'elo' };
  stats[key + 'EloHigh'] = { name: role + ' Elo 95% upper bound', unit: 'elo' };
  stats[key + 'EloRuns'] = { name: role + ' rating runs', unit: 'count' };
  stats[key + 'Match'] = { name: role + ' direct match score', unit: 'score', better: 'higher' };
  stats[key + 'Matches'] = { name: role + ' direct matches', unit: 'count' };
  stats[key + 'MatchCost'] = { name: role + ' direct match median cost', unit: 'usd', better: 'lower' };
}

export default {
  benchmark: 'cyberwarbench',
  url: site + '#leaderboard', feed,
  terms: 'Thoughtful Lab publishes aggregate results in leaderboard.json and elo-data.js. Its robots.txt has no disallow rule and the site lists no separate terms for these tables.',
  headline: 'The headline is the published mean solo defense score across seven scenarios. Pi is the shared harness. Other harnesses appear as systems. Solo attack, match scores and role ratings stay separate.',
  reference: ['Pi'], harnesses: 'system',
  stats, preserveSpreadLabels: true,
  aliases: {
    'Alibaba Qwen3.8 Max 0902': 'qwen3-8-max-0902',
    'Alibaba Qwen4 Max': 'qwen4-max',
    'Gemini 4 Helium': 'gemini-helium',
    'Meta Muse Glimmer 30B': 'muse-glimmer',
    'Thinking Machines Inkling 2 Small': 'inkling-2-small',
    'Thinking Machines Inkling 2 Mini': 'inkling-2-mini',
    'NVIDIA Nemotron 3.5 Super VL': 'nemotron-3-5-super-vl',
    'NVIDIA Nemotron 3 Ultra': 'nemotron-3-ultra',
  },
  async fetch() {
    const board = await fetchText(feed);
    return readBoard(board, await fetchText(ratingsFeed));
  },
} satisfies Leaderboard;
