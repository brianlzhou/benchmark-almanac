// Julia LLM Leaderboard (svilupp): automated Julia code generation benchmark scored by average test pass score (%).
// Reads both the Paid APIs and Local Models tables from svilupp/Julia-LLM-Leaderboard README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/svilupp/Julia-LLM-Leaderboard#results-preview';
const FEED = 'https://raw.githubusercontent.com/svilupp/Julia-LLM-Leaderboard/main/README.md';

function normalizeLocalName(raw: string): { model: string; submitter?: string } {
  const m = raw.trim().match(/^(.+?)\((Together\.ai|Fireworks\.ai|Groq|Anyscale|OpenRouter)\)$/i);
  if (m) return { model: m[1].trim(), submitter: m[2].trim() };
  return { model: raw.trim() };
}

const board: Leaderboard = {
  benchmark: 'julia-llm-leaderboard',
  url: PAGE,
  feed: FEED,
  terms: 'Public MIT-licensed GitHub repository README published by Jan Siml (svilupp).',
  aliases: {
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3-opus-20240229': 'claude-3-opus',
    'claude-3-sonnet-20240229': 'claude-3-sonnet',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'gpt-4-0125-preview': 'gpt-4-turbo-jan-2024',
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'mistral-large-2407': 'mistral-large-2-jul-2024',
    'mistral-large-2402': 'mistral-large',
    'gemini-1.0-pro-latest': 'gemini-1-0-pro',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Llama-3-70b-chat-hf': 'llama-3-70b',
    'Llama-3-8b-chat-hf': 'llama-3-8b',
  },
  stats: {
    latency: { name: 'Average Elapsed Time', unit: 'seconds', better: 'lower' },
    fullScoreCount: { name: 'Full-Score Runs', unit: 'count', better: 'higher' },
    zeroScoreCount: { name: 'Zero-Score Runs', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const ts = markdownTables(md);
    const paid = ts.find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Cost Cents/i.test(c)));
    const local = ts.find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Elapsed Median/i.test(c)));
    if (!paid) throw new Error('Julia LLM Leaderboard Paid APIs table not found');
    const rows: LeaderboardRow[] = [];

    for (const r of paid.slice(1)) {
      const rawModel = r[0]?.trim();
      const score = num(r[2]);
      if (!rawModel || score === undefined) continue;
      const elapsed = num(r[1]);
      const sd = num(r[paid[0].indexOf('Score Std Deviation')]);
      const zeros = num(r[4]);
      const fulls = num(r[5]);
      const cents = num(r[6]);
      const metrics: Record<string, number> = {};
      if (sd !== undefined) metrics.scoreSd = sd;
      if (elapsed !== undefined) metrics.latency = elapsed;
      if (zeros !== undefined) metrics.zeroScoreCount = zeros;
      if (fulls !== undefined) metrics.fullScoreCount = fulls;
      rows.push({
        model: guardSnapshot(rawModel),
        score,
        cost: cents !== undefined && cents > 0 ? round(cents / 100, 5) : undefined,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    if (local) {
      for (const r of local.slice(1)) {
        const rawCell = r[0]?.trim();
        const score = num(r[3]);
        if (!rawCell || score === undefined) continue;
        const { model, submitter } = normalizeLocalName(rawCell);
        const elapsed = num(r[1]);
        const sd = num(r[local[0].indexOf('Score Std Deviation')]);
        const zeros = num(r[6]);
        const fulls = num(r[7]);
        const metrics: Record<string, number> = {};
        if (sd !== undefined) metrics.scoreSd = sd;
        if (elapsed !== undefined) metrics.latency = elapsed;
        if (zeros !== undefined) metrics.zeroScoreCount = zeros;
        if (fulls !== undefined) metrics.fullScoreCount = fulls;
        rows.push({
          model: guardSnapshot(model),
          score,
          submitter,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }

    if (rows.length < 20) throw new Error(`Julia LLM Leaderboard expected >= 20 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
