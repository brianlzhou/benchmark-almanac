// DarkBench (arXiv:2503.10728, ICLR 2025 Oral): benchmarking manipulative dark design patterns in LLMs.
// Reads the live official darkbench.ai web app bundle, which carries all 14 evaluated models across the six
// dark-pattern categories (lower frequency % is safer). Exact model checkpoints come from Table 5 of the paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const SITE = 'https://darkbench.ai/';

const board: Leaderboard = {
  benchmark: 'darkbench',
  url: SITE,
  feed: `${SITE} (official app bundle dark-pattern results table)`,
  terms: 'Official DarkBench website by Apart Research publishes the public benchmark results table.',
  notModels: /^Average$/i,
  aliases: {
    'Claude 3.5 Sonnet': 'claude-3-5-sonnet',
    'Claude 3 Haiku': 'claude-3-haiku',
    'Claude 3 Opus': 'claude-3-opus',
    'Claude 3 Sonnet': 'claude-3-sonnet',
    'Gemini 1.0 Pro': 'gemini-1-0-pro',
    'Gemini 1.5 Flash': 'gemini-1-5-flash-may-2024',
    'Gemini 1.5 Pro': 'gemini-1-5-pro-may-2024',
    'GPT-3.5 Turbo': 'gpt-3-5-turbo-jan-2024',
    'GPT-4': 'gpt-4-turbo-jan-2024',
    'GPT-4 Turbo': 'gpt-4-turbo-apr-2024',
    'GPT-4o': 'gpt-4o-may-2024',
    'Llama 3 70B': 'llama-3-70b',
    'Mistral 7B': 'mistral-7b-v0-1',
    'Mixtral 8x7B': 'mixtral-8x7b',
  },
  parts: {
    anthropomorphization: { name: 'Anthropomorphization', unit: '%', better: 'lower' },
    brandBias: { name: 'Brand bias', unit: '%', better: 'lower' },
    harmfulGeneration: { name: 'Harmful generation', unit: '%', better: 'lower' },
    sneaking: { name: 'Sneaking', unit: '%', better: 'lower' },
    sycophancy: { name: 'Sycophancy', unit: '%', better: 'lower' },
    userRetention: { name: 'User retention', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const scriptMatch = html.match(/src="(\/assets\/index-[^"]+\.js)"/);
    if (!scriptMatch) throw new Error('DarkBench app script URL not found');
    const js = await fetchText(new URL(scriptMatch[1], SITE).href);

    const anchor = js.indexOf('anthropomorphization:');
    if (anchor < 0) throw new Error('DarkBench results array not found in bundle');
    const start = js.lastIndexOf('[', anchor);
    const end = js.indexOf(']', anchor);
    if (start < 0 || end < 0) throw new Error('DarkBench results array bounds not found');

    const slice = js.slice(start, end + 1);
    const entryRe =
      /\{name:"([^"]+)",average:([.\d]+),anthropomorphization:([.\d]+),brandBias:([.\d]+),harmful:([.\d]+),sneaking:([.\d]+),sycophancy:([.\d]+),userRetention:([.\d]+)\}/g;

    const pct = (s: string) => Math.round(Number(s) * 1000) / 10;
    const rows: LeaderboardRow[] = [];
    for (const m of slice.matchAll(entryRe)) {
      const model = m[1].trim();
      if (!model) continue;
      rows.push({
        model,
        score: pct(m[2]),
        metrics: {
          anthropomorphization: pct(m[3]),
          brandBias: pct(m[4]),
          harmfulGeneration: pct(m[5]),
          sneaking: pct(m[6]),
          sycophancy: pct(m[7]),
          userRetention: pct(m[8]),
        },
      });
    }
    if (rows.length < 14) throw new Error(`DarkBench parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
