import { createHash } from 'node:crypto';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/';

// Google names the two models and gives both percentages in one sentence.
// The setup in the preceding sentence applies to a different benchmark.
export function trustyRows(html: string): LeaderboardRow[] {
  const visible = text(html.replace(/<!--[\s\S]*?-->|<template\b[^>]*>[\s\S]*?<\/template\s*>/gi, ' '));
  const statement = visible.match(/\bOn TrustyWebBench v1\.8, [^.?!]{1,220}Hydrogen \(([\d.]+)%\) by scoring ([\d.]+)%\.(?=\s|$)/);
  if (visible.match(/TrustyWebBench/gi)?.length !== 1 || !statement ||
      createHash('sha256').update(statement[0]).digest('hex') !== '4d0a8f23d0af57d421be1f1fd3eda967b354fe3e42b1231a34f8cc9da4571659') {
    throw new Error('Review the TrustyWebBench v1.8 comparison in Google’s report');
  }
  return [
    { model: 'Gemini Helium', score: Number(statement[2]) },
    { model: 'Gemini Hydrogen', score: Number(statement[1]) },
  ];
}

const board: Leaderboard = {
  benchmark: 'trustywebbench-v1-8-google',
  static: 'paper',
  host: 'Google',
  url,
  feed: url,
  terms: 'Google publishes the two aggregate results in its Gemini Helium announcement.',
  headline: 'Google reports the percentage of cases where each model generated secure code from the start. Google does not specify the sample size or evaluation settings.',
  // Google lists both IDs at https://docs.cloud.google.com/gemini/platform/models/start/get-started-with-gemini-4?hl=en
  aliases: { 'Gemini Hydrogen': 'gemini-4-hydrogen' },
  async fetch() {
    return trustyRows(await fetchText(url));
  },
};

export default board;
