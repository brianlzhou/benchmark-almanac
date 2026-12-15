import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const site = 'https://code2bench.github.io/';
const feed = site + 'results.json';
const suite = ['SC-Python', 'WSC-Python', 'SC-Java'] as const;
const names = ['scPython', 'wscPython', 'scJava'] as const;
const aliases: Record<string, string> = {
  'Claude-Sonnet-4': 'claude-sonnet-4',
  'LLAMA-4-scout': 'llama-4-scout',
  'Qwen3-32B': 'qwen3-32b',
  'Mistral-Small-3.1-24B': 'mistral-small-3-1',
  'Qwen3-8b': 'qwen3-8b',
  'Gemma-3n-e4b-it': 'gemma-3n-e4b',
  'Qwen3-1.7b': 'qwen3-1-7b',
};
function object(x: unknown, keys?: readonly string[]): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Error('Expected a Code2Bench object');
  const fields = Object.keys(x);
  if (
    !fields.length ||
    fields.some((k) => !k || ['__proto__', 'constructor', 'prototype'].includes(k)) ||
    (keys && (fields.length !== keys.length || !keys.every((k) => Object.hasOwn(x, k))))
  )
    throw new Error('Code2Bench fields changed');
  return x as Record<string, unknown>;
}
function number(x: unknown, isSize = false): number {
  if (typeof x !== 'number' || !Number.isFinite(x) || (isSize ? x <= 0 : x < 0 || x > 100))
    throw new Error('Invalid Code2Bench number');
  return x;
}
export function readCode2Bench(text: string, html: string): LeaderboardRow[] {
  if (
    text.length > 2000000 ||
    html.length > 2000000 ||
    !html.includes('Code2Bench-2509') ||
    !html.includes('id="Average" checked') ||
    !html.includes('const LANGUAGES = ["SC-Python", "WSC-Python", "SC-Java"]') ||
    !html.includes('values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)') ||
    !html.includes('fetch("results.json")') ||
    !html.includes('temperature = 0')
  )
    throw new Error('Review the Code2Bench release or score calculation');
  const data = object(JSON.parse(text));
  // Every accepted record has exactly six property names: model, pass@1, size and three suites.
  // Only numbers and objects are allowed as values. A duplicate key would otherwise vanish in JSON.parse.
  if ((text.match(/"(?:\\.|[^"\\])*"\s*:/g)?.length ?? 0) !== 6 * Object.keys(data).length)
    throw new Error('Duplicate Code2Bench key');
  const seen = new Set<string>();
  const rows = Object.entries(data).map(([label, v]) => {
    if (
      !/^[\p{L}\p{N}][\p{L}\p{N} ._+()/-]{0,100}$/u.test(label) ||
      label.trim() !== label ||
      seen.has(label.toLowerCase()) ||
      /^(?:random|human|oracle|chance|baseline|average)$/i.test(label)
    )
      throw new Error('Unexpected Code2Bench model label');
    seen.add(label.toLowerCase());
    const r = object(v, ['pass@1', 'size']),
      pass = object(r['pass@1'], suite);
    const scores = suite.map((k) => number(pass[k]));
    const score = Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1));
    const model = Object.hasOwn(aliases, label) ? label : label + ' (Code2Bench label)';
    return {
      model,
      score,
      setting: 'Code2Bench-2509 · greedy · temperature 0',
      link: site,
      metrics: { ...Object.fromEntries(names.map((k, j) => [k, scores[j]])), boardSize: number(r.size, true) },
    };
  });
  if (rows.length < 10) throw new Error('Incomplete Code2Bench release');
  return rows;
}
const board: Leaderboard = {
  benchmark: 'code2bench',
  url: site,
  feed,
  aliases,
  terms:
    'The authors publish the Code2Bench-2509 results as public JSON. Scores and chart values are credited to the leaderboard.',
  headline:
    'The leaderboard averages pass@1 percentages for SC-Python, WSC-Python and SC-Java and rounds to one decimal place. It uses greedy decoding.',
  parts: Object.fromEntries(
    suite.map((s, j) => [names[j], { name: s, unit: '%', better: 'higher' as const, group: 'Suite' }]),
  ),
  stats: {
    boardSize: {
      name: 'Leaderboard size',
      unit: 'billions',
      note: 'The authors use this value on the size axis. It may differ from a documented parameter count.',
    },
  },
  chart: {
    title: 'Pass@1 by leaderboard size',
    x: { key: 'boardSize', label: 'Leaderboard size', unit: 'B' },
    y: { key: 'score', label: 'Average pass@1', unit: '%', better: 'higher' },
    note: 'The leaderboard labels this axis Act. Size. We keep the JSON values before the site rounds them to whole billions.',
  },
  async fetch() {
    const html = await fetchText(site);
    return readCode2Bench(await fetchText(feed), html);
  },
};
export default board;
