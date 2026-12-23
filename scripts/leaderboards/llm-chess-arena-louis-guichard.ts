// The full standings include rows that the initial view hides. Technical errors
// use a separate recent sample. Its denominator can differ from rated games.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://chess.louisguichard.fr/leaderboard';
const headings = '#|Player|ELO|Rated games|W/D/L|Time/Move|Cost/50 moves|Error Rate';
const errorScope = 'Technical failures in up to 50 recent games, including unrated games';

// Keep all 57 reviewed model and provider pairs even if other models join.
export const reviewedChessModels: Record<string, string[]> = {
  anthropic: ['Claude Opus 4.1', 'Claude Sonnet 4', 'Claude Sonnet 4.5'],
  deepseek: ['DeepSeek R1', 'DeepSeek V3', 'DeepSeek V3.1', 'DeepSeek V3.2', 'DeepSeek V4 Flash', 'DeepSeek V4 Pro', 'DeepSeek V4.1 Flash 1214'],
  google: ['Gemini 2.5 Flash', 'Gemini 2.5 Flash Lite', 'Gemini 2.5 Pro', 'Gemini 3 Flash', 'Gemini 3 Pro',
    'Gemini 3.1 Flash Lite', 'Gemini 3.5 Flash', 'Gemini 3.5 Flash Lite', 'Gemma 3 27B', 'Gemma 4 26B A4B', 'Gemma 4 31B'],
  'meta-llama': ['Llama 4 Maverick'],
  minimax: ['MiniMax M2', 'MiniMax M2.1', 'MiniMax M3.1 Flash'],
  mistralai: ['Ministral 14b', 'Mistral 5 Flash', 'Mistral 5 Nano', 'Mistral Large 3', 'Mistral Medium 3.1', 'Mistral Medium 3.5', 'Mistral Small 4'],
  moonshotai: ['Kimi K2', 'Kimi K2.5'],
  nvidia: ['Nemotron 3.5 Lightning'],
  openai: ['GPT-4o', 'GPT-5', 'GPT-5 Mini', 'GPT-5 Nano', 'GPT-5.1', 'GPT-5.4 Mini', 'GPT-5.4 Nano',
    'GPT-5.6 Luna', 'GPT-5.6 Terra', 'GPT-6 Luna', 'GPT-OSS 120B', 'GPT-OSS 20B', 'o3'],
  qwen: ['Qwen3 30B', 'Qwen3.6 Flash', 'Qwen4 35B A3B'],
  'x-ai': ['Grok 3', 'Grok 4', 'Grok 4.1 Fast', 'Grok 4.3', 'Grok 4.5'],
  'z-ai': ['GLM 5.3 Flash'],
};

function check(value: unknown, field: string): asserts value {
  if (!value) throw new Error('Review chess standings: ' + field);
}

function numeric(cell: string, pattern: RegExp, field: string): number {
  const hit = cell.match(pattern);
  check(hit && Number.isFinite(+hit[1]), field);
  return +hit[1];
}

export function chessStandings(source: string): LeaderboardRow[] {
  const page = source.replace(/<!--[\s\S]*?-->|<(script|style|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const found = tables(page).filter(t => t[0]?.map(c => c.text).join('|') === headings);
  check(found.length === 1 && found[0].length >= 58, 'full table');
  const [header, ...body] = found[0];
  check(header[7].attrs.title === errorScope, 'error window');
  const providers = new Map<string, string>();
  let last = Infinity;
  const rows = body.map((c, i) => {
    check(c.length === 8 && c[0].text === String(i + 1), 'rank or column count');
    const names = Array.from(c[1].html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), p => text(p[1]));
    const [model, provider] = names;
    check(names.length === 2 && model && provider && !providers.has(model), 'participant');
    providers.set(model, provider);
    const score = numeric(c[2].text, /^(\d+)$/, 'Elo');
    const trials = numeric(c[3].text, /^([1-9]\d*)$/, 'rated games');
    check(Number.isSafeInteger(score) && score <= last && Number.isSafeInteger(trials), 'ratings or counts');
    last = score;
    const rates = c[4].text.match(/^(\d+)% (\d+)% (\d+)%$/);
    check(rates, 'outcomes');
    const [wins, draws, losses] = rates.slice(1).map(Number);
    // Independently rounded percentages need not total 100. Verify a possible
    // partition of the rated games without fabricating unreported counts.
    let min = 0, max = 0;
    for (const rate of [wins, draws, losses]) {
      const lo = Math.max(0, Math.ceil((2 * rate - 1) * trials / 200));
      const hi = Math.min(trials, Math.floor((2 * rate + 1) * trials / 200));
      check(lo <= hi, 'rounded outcome');
      min += lo;
      max += hi;
    }
    check(min <= trials && trials <= max, 'outcome totals');
    const secondsPerMove = numeric(c[5].text, /^(\d+)s$/, 'time unit');
    const costPer50Moves = numeric(c[6].text, /^\$(\d+\.\d{2})$/, 'dollar quote');
    const errorRate = numeric(c[7].text, /^(\d+(?:\.\d)?)%$/, 'error rate');
    const samples = [...c[7].html.matchAll(/\btitle="This model failed to return a valid response in (\d+) of its last (\d+) games?\.( Limited data \(fewer than 10 games\)\.)?"/g)];
    check(samples.length === 1, 'error counts');
    const [, errors, sample, limited] = samples[0];
    const recentFailures = +errors, recentGames = +sample;
    check(recentGames > 0 && recentGames <= 50 && recentFailures <= recentGames &&
      !!limited === (recentGames < 10) && Math.abs(Math.round(errorRate * 10) * recentGames - 1000 * recentFailures) * 2 <= recentGames, 'error denominator');
    const open = /\btitle="Model weights are publicly available\."/.test(c[1].html);
    check(open === /\bOpen-source\b/.test(c[1].text), 'open weights label');
    return { model, score, trials, ...(open ? { open: true } : {}),
      metrics: { rank: i + 1, wins, draws, losses, secondsPerMove, costPer50Moves, errorRate, recentFailures, recentGames } };
  });
  for (const [provider, names] of Object.entries(reviewedChessModels)) {
    for (const name of names) check(providers.get(name) === provider, 'missing or renamed model ' + name);
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'llm-chess-arena-louis-guichard', url: feed, feed,
  terms: 'The robots file gives content signal definitions without directives. The project uses MIT for its software. The standings list no separate score license. https://github.com/louisguichard/llm-chess-arena/blob/main/LICENSE.txt',
  headline: 'Arena Elo uses rated games. Technical failures use a separate sample of up to 50 recent games, including unrated games.',
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    wins: { name: 'Win rate', unit: '%', better: 'higher' },
    draws: { name: 'Draw rate', unit: '%' },
    losses: { name: 'Loss rate', unit: '%', better: 'lower' },
    secondsPerMove: { name: 'Seconds per move', unit: 'seconds', better: 'lower' },
    costPer50Moves: { name: 'Cost per 50 moves ($)', better: 'lower', note: 'The December 21 comparison preserves the earlier euro prices per game.' },
    errorRate: { name: 'Technical error rate', unit: '%', better: 'lower' },
    recentFailures: { name: 'Recent technical failures', unit: 'count' },
    recentGames: { name: 'Games in the error sample', unit: 'count', note: 'The publisher marks samples below ten games as limited.' },
  },
  // Keep the existing release assignments for labels that do not identify
  // a unique snapshot in the catalog. The source supplies no run dates.
  aliases: {
    'DeepSeek R1': 'deepseek-r1-may-2025',
    'DeepSeek V3': 'deepseek-v3-mar-2025',
    'Gemini 2.5 Flash': 'gemini-2-5-flash-sep-2025',
    'Gemini 2.5 Flash Lite': 'gemini-2-5-flash-lite-sep-2025',
    'Gemini 2.5 Pro': 'gemini-2-5-pro-jun-2025',
    'GPT-4o': 'gpt-4o-mar-2025',
    'Kimi K2': 'kimi-k2-sep-2025',
    'Qwen3 30B': 'qwen3-30b-a3b',
    'Qwen3.6 Flash': 'qwen-3-6-flash',
  },
  async fetch() { return chessStandings(await fetchText(feed)); },
};
export default board;
