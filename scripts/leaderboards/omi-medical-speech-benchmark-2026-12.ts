// Omi changed the evaluation set, dose scoring and default ranking in December.
// The page's data file is a JSON assignment. Do not execute the downloaded script.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://omi.health/benchmark';
const path = '/js/bench-data.js?v=2026-12-16c';
const feed = new URL(path, url).href;
const sets = {
  all: ['All use cases', 10.8],
  conversations: ['Conversations', 3.7],
  dictation: ['Dictation', 2],
  speech: ['Clinical speech', 4.9],
} as const;
const measures = {
  wer: 'Word error rate',
  mwer: 'Medical term error rate',
  drug: 'Drug-name error rate',
  numunit: 'Missed numbers with units',
  dose: 'Dose error rate',
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  latencyP95: { name: '95th percentile latency', unit: 'seconds', better: 'lower' },
  throughput: { name: 'Batch speed relative to real time', unit: 'speedup', better: 'higher' },
};
for (const [field, name] of Object.entries(measures)) {
  if (field !== 'wer') stats[field] = { name, unit: '%', better: 'lower' };
  for (const [set, [label]] of Object.entries(sets)) {
    if (set !== 'all') parts[set + '_' + field] = { name: label + ' (' + name.toLowerCase() + ')', group: name, unit: '%', better: 'lower' };
  }
}

type Result = { score?: number; metrics: Record<string, number> };
function keys(value: unknown, exact: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).sort().join('|') !== [...exact].sort().join('|')) throw Error('Omi December fields changed');
}

export function decemberRows(source: string): LeaderboardRow[] {
  const json = /^\s*\/\* Omi private medical speech benchmark, December 2026\. Error rates in %, lower is better\. \*\/\s*window\.OMI_BENCH\s*=\s*(\{[\s\S]*\});\s*$/.exec(source);
  if (!json) throw Error('Unknown Omi December data format');
  const data = JSON.parse(json[1]);
  keys(data, ['batch', 'live', 'speed']);
  keys(data.speed, ['batch', 'live']);
  const rows: LeaderboardRow[] = [];
  for (const mode of ['batch', 'live'] as const) {
    const batch = mode === 'batch';
    const count = batch ? 11 : 10;
    const results = new Map<string, Result>();
    keys(data[mode], Object.keys(sets));
    for (const [set, [, hours]] of Object.entries(sets)) {
      const table = data[mode][set];
      keys(table, ['hours', 'metrics']);
      if (table.hours !== hours) throw Error('Omi December audio set changed');
      keys(table.metrics, Object.keys(measures));
      for (const field of Object.keys(measures)) {
        keys(table.metrics[field], ['rows']);
        const scores = table.metrics[field].rows;
        if (!Array.isArray(scores) || scores.length !== count) throw Error('Incomplete Omi December results');
        // The five rankings and the four audio selections have different orders.
        const seen = new Set<string>();
        for (const pair of scores) {
          if (!Array.isArray(pair) || pair.length !== 2) throw Error('Malformed Omi score');
          const [model, score] = pair;
          if (typeof model !== 'string' || !model || model.trim() !== model || seen.has(model) ||
              !Number.isFinite(score) || score < 0) throw Error('Invalid Omi score or model');
          seen.add(model);
          if (set === 'all' && field === 'wer') results.set(model, { score, metrics: {} });
          else {
            const result = results.get(model);
            if (!result) throw Error('Omi model mismatch across rankings');
            result.metrics[set === 'all' ? field : set + '_' + field] = score;
          }
        }
      }
    }

    // Batch publishes seconds and throughput. Realtime publishes milliseconds.
    // Untimed models keep their accuracy results, with no invented timing values.
    const speed = data.speed[mode];
    if (!Array.isArray(speed) || speed.length !== (batch ? 10 : 8)) throw Error('Omi speed coverage changed');
    for (const timing of speed) {
      if (!Array.isArray(timing) || timing.length !== (batch ? 4 : 3)) throw Error('Malformed Omi timing');
      const [model, median, p95, throughput] = timing;
      const result = results.get(model);
      if (!result || result.metrics.latency !== undefined || !timing.slice(1).every(x => Number.isFinite(x) && x > 0) ||
          median > p95) throw Error('Invalid Omi timing or model');
      result.metrics.latency = batch ? median : median / 1000;
      result.metrics.latencyP95 = batch ? p95 : p95 / 1000;
      if (batch) result.metrics.throughput = throughput;
    }
    for (const [name, { score, metrics }] of results) {
      if (score === undefined || Object.keys(metrics).length < 19) throw Error('Incomplete Omi metrics');
      // The provider has two transcription products. The live label does not say which one ran.
      const model = !batch && name === 'OpenAI GPT Transcribe' ? name + ' (realtime model unspecified)' : name;
      rows.push({ model, setting: batch ? 'batch' : 'realtime', score, metrics });
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'omi-medical-speech-benchmark-2026-12', url, feed, parts, stats,
  terms: 'Omi Health publishes the December 2026 benchmark and its data file on the public benchmark page.',
  headline: 'The board opens on overall word error rate. Omi pools word counts across 10.8 hours of recordings. Batch and realtime results use different timing rules.',
  async fetch() {
    const html = (await fetchText(url)).replace(/<!--[\s\S]*?-->|<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
    const files = [...html.matchAll(/<script\b[^>]*\bsrc="(\/js\/bench-data\.js[^"]*)"/gi)];
    if (!html.includes('Medical Speech-to-Text Benchmark, December 2026') || files.length !== 1 ||
        files[0][1] !== path || !/id="board"[^>]*data-mode="batch"[^>]*data-set="all"[^>]*data-metric="wer"/.test(html)) {
      throw Error('Omi December edition or headline changed');
    }
    return decemberRows(await fetchText(feed));
  },
};
export default board;
