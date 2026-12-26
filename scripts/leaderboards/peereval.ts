import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://peereval-ai.github.io/';
// PAIR uses the original MODELS order on both axes. CI and ELO are keyed by the publisher's ID.
const roster = [
  ['claude-opus-5-5','Claude Opus 5.5','Anthropic','claude-opus-5-5','opus'],
  ['glm-5.3','GLM-5.3','Zhipu AI','glm-5-3','glm'],
  ['gpt-6-astra','GPT-6 Astra','OpenAI','gpt-6-astra','astra'],
  ['kimi-k3','Kimi K3','Moonshot AI','kimi-k3','kimi'],
  ['grok-4.6','Grok 4.6','xAI','grok-4-6','grok'],
  ['qwen3.8-27b','Qwen3.8-27B','Alibaba','qwen-3-8-27b','qwen'],
  ['muse-glimmer-30b','Muse Glimmer 30B','Meta','muse-glimmer','muse'],
];
const tabs = { overall:'Overall', hle:'HLE', arena:'Arena-Hard v2', eq:'EQ-Bench Creative v3' };
const keys = Object.keys(tabs);

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('PeerEval: ' + why);
}
function exact(o: unknown, names: string[]): asserts o is Record<string, unknown> {
  check(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === names.length &&
    names.every(k => Object.hasOwn(o, k)), 'unexpected keys');
}
function fraction(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
}
function literal(script: string, key: string): unknown {
  const matches = [...script.matchAll(new RegExp('^\\s*var\\s+' + key + '\\s*=\\s*([^;]+);', 'gm'))];
  check(matches.length === 1, 'expected one ' + key + ' declaration');
  // MODELS and CATS use bare property names. Accept JSON numbers and strings only, with no executable expressions.
  const raw = matches[0][1].replace(/([{,]\s*)([a-z]+)\s*:/g, '$1"$2":');
  let count = 0;
  let result: unknown;
  try {
    result = JSON.parse(raw, (k, v) => {
      if (v && typeof v === 'object' && !Array.isArray(v)) count += Object.keys(v).length;
      return v;
    });
  } catch { throw new Error('PeerEval: malformed ' + key); }
  check(count === (raw.match(/"[^"]*"\s*:/g) ?? []).length, 'duplicate property');
  return result;
}

export function peerEvalRows(page: string): LeaderboardRow[] {
  const body = page.replace(/<!--[\s\S]*?-->|<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  const scripts = [...body.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => s.includes('var MODELS'));
  check(scripts.length === 1, 'missing or duplicate model data');
  const script = scripts[0];
  check(body.includes('Models are ranked by PRD Peer Rank score.') &&
    script.includes('PRD score over all three benchmarks') && script.includes('1,000 resamples of questions') &&
    script.includes('95% bootstrap intervals') && script.includes('[low, high, rank_ub]') &&
    script.includes('[elo, 95% CI low, high]') && script.includes('ties = half') &&
    script.includes('same order as MODELS') && script.includes('PAIR[r][c]') &&
    script.includes('every pair is judged in both display orders.') &&
    script.includes('m.bias.toFixed(1) + " pp'), 'scoring or interval definition');
  const cats = literal(script, 'CATS');
  check(Array.isArray(cats) && cats.length === keys.length &&
    Object.entries(tabs).every(([k,v],i) => cats[i]?.key === k && cats[i]?.label === v), 'benchmark tabs');
  const models = literal(script, 'MODELS');
  const ci = literal(script, 'CI'), elo = literal(script, 'ELO'), pair = literal(script, 'PAIR');
  check(Array.isArray(models) && models.length === roster.length, 'model roster');
  exact(ci, roster.map(r => r[0]));
  exact(elo, roster.map(r => r[0]));
  check(Array.isArray(pair) && pair.length === roster.length &&
    pair.every(r => Array.isArray(r) && r.length === roster.length), 'pairwise shape');
  const rows: LeaderboardRow[] = [];
  for (const [i, [key, model, org]] of roster.entries()) {
    const m: unknown = models[i];
    exact(m, ['key','name','org','short','icon',...keys,'weight','bias']);
    check(m.key === key && m.name === model && m.org === org, 'model order, version or organization changed');
    check(fraction(m.overall) && fraction(m.weight) && typeof m.bias === 'number' && Math.abs(m.bias) <= 100, 'weight or bias');
    const metrics: Record<string, number> = { judgeWeight:m.weight, selfBias:m.bias };
    const c = ci[key], e = elo[key];
    exact(c, keys);
    exact(e, keys);
    const row: LeaderboardRow = { model, score:m.overall, metrics, preserveSourceNumbers:true };
    for (const tab of keys) {
      const prd = m[tab], interval = c[tab], rating = e[tab];
      check(Array.isArray(interval) && interval.length === 3 && Array.isArray(rating) && rating.length === 3, 'interval shape');
      const [low, high, bound] = interval;
      const [value, from, to] = rating;
      check(fraction(prd) && fraction(low) && fraction(high) && low < high && low <= prd && prd <= high &&
        Number.isInteger(bound) && bound >= 1 && bound <= roster.length, 'invalid PRD interval or rank');
      check(rating.every(Number.isSafeInteger) && from <= value && value <= to && from < to, 'invalid Elo interval');
      const prefix = tab === 'overall' ? '' : tab + '_';
      if (!prefix) Object.assign(row, { low, high });
      else Object.assign(metrics, { [tab]:prd, [tab+'Low']:low, [tab+'High']:high });
      metrics[prefix+'rankBound'] = bound;
      metrics[prefix+'elo'] = value;
      metrics[prefix+'eloLow'] = from;
      metrics[prefix+'eloHigh'] = to;
    }
    for (const [j, opponent] of roster.entries()) {
      const win = pair[i][j];
      if (i === j) { check(win === null, 'self comparison'); continue; }
      const reverse = pair[j][i];
      check(fraction(win) && fraction(reverse) && Math.abs(win + reverse - 1) <= 0.00010001, 'inconsistent pairwise shares');
      metrics['vs_' + opponent[4]] = win;
    }
    rows.push(row);
  }
  check(Math.abs(rows.reduce((s,r) => s + r.metrics!.judgeWeight, 0) - 1) <= roster.length * 0.00005, 'judge weights');
  for (const row of rows) for (const tab of keys) {
    const global = tab === 'overall';
    const upper = global ? row.high! : row.metrics![tab+'High'];
    const ahead = rows.filter(r => (global ? r.low! : r.metrics![tab+'Low']) > upper);
    check(row.metrics![global ? 'rankBound' : tab+'_rankBound'] === 1 + ahead.length, 'rank bound disagrees with intervals');
  }
  return rows;
}

const stats: Record<string, BoardStat> = {
  judgeWeight: { name:'Judge weight', unit:'score', note:'The seven weights sum to one.' },
  selfBias: { name:'Self-bias in percentage points', unit:'score', note:'The judge’s preference for its own answer above the preference of the other judges.' },
};
for (const [key, label] of Object.entries(tabs)) {
  const prefix = key === 'overall' ? '' : key + '_';
  stats[prefix+'rankBound'] = { name: label + ' rank bound', unit:'count', better:'lower', note:'The best plausible rank from the 95% PRD intervals.' };
  stats[prefix+'elo'] = { name: label + ' Elo', unit:'elo', better:'higher' };
}
for (const [, name, , , key] of roster) {
  stats['vs_'+key] = { name:'Win share against ' + name, unit:'score', better:'higher', note:'Ties count as half a win.' };
}
export default {
  benchmark:'peereval', url, feed:url,
  terms:'PeerEval publishes the first release and its score intervals for public reference.',
  aliasesOnly:true, aliases:Object.fromEntries(roster.map(([,name,,id]) => [name,id])),
  parts:{ hle:'Humanity’s Last Exam', arena:'Arena-Hard v2', eq:'EQ-Bench Creative Writing v3' },
  stats,
  async fetch() { return peerEvalRows(await fetchText(url)); },
} satisfies Leaderboard;
