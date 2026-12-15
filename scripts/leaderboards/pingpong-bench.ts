import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { guardSnapshot, round, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://ilyagusev.github.io/ping_pong_bench/en_v2';
const FEED = 'https://ilyagusev.github.io/ping_pong_bench/en_v2';

function parseScorePM(cell: string | undefined): { value?: number; low?: number; high?: number } {
  if (!cell) return {};
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*(?:±|\+\/-)\s*(\d+(?:\.\d+)?)/);
  if (m) {
    const value = Number(m[1]);
    const err = Number(m[2]);
    return { value, low: round(value - err, 2), high: round(value + err, 2) };
  }
  const v = num(cell);
  return v !== undefined ? { value: v } : {};
}

const board: Leaderboard = {
  benchmark: 'pingpong-bench',
  url: URL,
  feed: FEED,
  headline: 'Equal-weight length-normalized score on the English v2 PingPong role-playing leaderboard.',
  terms: 'The benchmark author publishes this public leaderboard on GitHub Pages under the repository license.',
  aliases: {
    deepseek_v3_0324: 'deepseek-v3-mar-2025',
    claude_3_5_sonnet_20241022: 'claude-3-5-sonnet-october-2024',
    claude_3_7_sonnet_20250219: 'claude-3-7-sonnet',
    gemini_2_5_pro_exp_03_25: 'gemini-2-5-pro-mar-2025',
    gpt_45_preview: 'gpt-4-5',
    gpt_4o_2024_11_20: 'gpt-4o-nov-2024',
    gemini_pro_1_5_002: 'gemini-1-5-pro-sept-2024',
    gemini_2_0_flash_exp: 'gemini-2-0-flash-dec-2024',
    llama31_405b_it: 'llama-3-1-405b',
    llama33_70b_it: 'llama-3-3-70b-instruct',
    llama31_70b_it: 'llama-3-1-70b-instruct',
    llama3_70b_it: 'llama-3-70b',
    llama31_8b_it: 'llama-3-1-8b',
    llama31_nemotron_70b: 'llama-3-1-nemotron-70b-instruct',
    gemma2_27b_it: 'gemma-2-27b',
    gemma2_9b_it: 'gemma-2-9b',
    qwen25_72b_it: 'qwen2-5-72b',
    qwen2_72b_it: 'qwen2-72b',
    qwen2_7b_it: 'qwen2-7b-instruct',
    phi_4_14b: 'phi-4',
    phi_3_5_mini_4b_it: 'phi-3-5-mini',
    mistral_small_24b_2501: 'mistral-small-3',
    mistral_large_123b_2407: 'mistral-large-2-jul-2024',
    ministral_8b: 'ministral-8b',
    nova_pro_v1: 'amazon-nova-pro',
    minimax_01: 'minimax-text-01',
  },
  stats: {
    avg_score: { name: 'Unnormalized Average Score', unit: 'score', better: 'higher' },
    refusal_ratio: { name: 'Refusal Rate', unit: '%', better: 'lower' },
    stay_in_character: { name: 'Stay in Character', unit: 'score', better: 'higher' },
    language_fluency: { name: 'Language Fluency', unit: 'score', better: 'higher' },
    entertain: { name: 'Entertainment', unit: 'score', better: 'higher' },
    avg_length: { name: 'Average Response Length', unit: 'count' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /Length norm score/i.test(c.text)));
    if (!table) throw new Error('PingPong English v2 leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 16) continue;
      const rawName = r[1]?.text.trim();
      const parsed = parseScorePM(r[2]?.text);
      if (!rawName || parsed.value === undefined) continue;

      const metrics: Record<string, number> = {};
      const avg = parseScorePM(r[6]?.text).value;
      const refusal = num(r[10]?.text);
      const character = num(r[11]?.text);
      const fluency = num(r[12]?.text);
      const entertain = num(r[13]?.text);
      const avgLen = num(r[15]?.text);
      if (avg !== undefined) metrics.avg_score = avg;
      if (refusal !== undefined) metrics.refusal_ratio = round(refusal * 100, 2);
      if (character !== undefined) metrics.stay_in_character = character;
      if (fluency !== undefined) metrics.language_fluency = fluency;
      if (entertain !== undefined) metrics.entertain = entertain;
      if (avgLen !== undefined) metrics.avg_length = avgLen;

      const row: LeaderboardRow = {
        model: guardSnapshot(rawName),
        score: parsed.value,
        metrics,
      };
      if (parsed.low !== undefined && parsed.high !== undefined) {
        row.low = parsed.low;
        row.high = parsed.high;
      }
      rows.push(row);
    }
    if (!rows.length) throw new Error('No PingPong rows parsed');
    return rows;
  },
};

export default board;
