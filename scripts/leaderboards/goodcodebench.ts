import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/PeiYangLiu/GoodCodeBench';
const FEED = 'https://raw.githubusercontent.com/PeiYangLiu/GoodCodeBench/main/README.md';

// Explicit display names and configuration IDs from the two README tables.
// These are keys for reading output limits only. They never resolve a row's model.
const configIds: Record<string, string> = {
  'GPT-6.2 Astra': 'gpt-6.2-astra',
  'GPT-6.2 Sol': 'gpt-6.2-sol',
  'Claude Fable 5.2': 'claude-fable-5.2',
  'GPT-6.1 Terra': 'gpt-6.1-terra',
  'GPT-6 Astra': 'gpt-6-astra',
  'GPT-6.1 Sol': 'gpt-6.1-sol',
  'Grok-4.7': 'grok-4.7',
  'Gemini 4 Carbon': 'gemini-4-carbon',
  'Kimi-K3.1-Pro': 'kimi-k3.1-pro',
  'GPT-6 Luna': 'gpt-6-luna',
  'Kimi-K3': 'kimi-k3',
  'GLM-5.3': 'glm-5.3',
  'DeepSeek-V4.1-Flash-1017': 'deepseek-v4.1-flash-1017',
  'Gemini 3.8 Flash': 'gemini-3.8-flash',
  'Qwen3.8-27B': 'qwen3.8-27b',
  'Gemma-4-31B-IT': 'gemma-4-31b-it',
};

function outputLimits(tables: string[][][]): Map<string, number> {
  const config = tables.find((g) =>
    cleanCell(g[0]?.[0] ?? '') === 'Model(s)' && cleanCell(g[0]?.[2] ?? '') === 'Max Output Tokens',
  );
  if (!config) throw new Error('GoodCodeBench output limits table missing');
  const limits = new Map<string, number>();
  for (const r of config.slice(1)) {
    const names = cleanCell(r[0]).split(/\s*,\s*/);
    const values = cleanCell(r[2]).split(/\s*\/\s*/);
    // A single limit applies to all listed models. The Gemini row lists two limits in model order.
    if (values.length !== 1 && values.length !== names.length) throw new Error('Ambiguous output limits');
    names.forEach((name, i) => {
      const s = values.length === 1 ? values[0] : values[i];
      const value = Number(s.replace(/,/g, ''));
      if (!name || limits.has(name) || !/^\d+(?:,\d{3})*$/.test(s) || !Number.isSafeInteger(value) || value <= 0) {
        throw new Error('Invalid GoodCodeBench output limit for ' + name);
      }
      limits.set(name, value);
    });
  }
  return limits;
}

export default {
  benchmark: 'goodcodebench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official GoodCodeBench repository README (arXiv:2612.07307).',
  headline: 'Overall task resolution rate (Resolved 3/3 out of N=100 tasks, %) from the official GoodCodeBench README, with Gate 1 pass rate, Res./Gate 1, and LOFO in stats.',
  stats: {
    gate1: { name: 'Gate 1 pass rate (C)', unit: '%', better: 'higher' },
    resOverGate1: { name: 'Resolved given Gate 1', unit: '%', better: 'higher' },
    lofo: { name: 'Leave-one-filter-out (LOFO)', unit: '%', better: 'higher' },
    maxOutputTokens: { name: 'Maximum output tokens', unit: 'tokens', note: 'The configured limit for each call.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /Gate 1/i.test(cleanCell(g[0]?.[3] ?? '')) && /Resolved/i.test(cleanCell(g[0]?.[4] ?? '')),
    );
    if (!t || cleanCell(t[0][5]) !== '95% CI') throw new Error('GoodCodeBench resolved score and 95% CI columns missing');
    const limits = outputLimits(tables);
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const resolved = firstNum(r[4]);
      if (resolved === undefined) continue;
      const metrics: Record<string, number> = {};
      const g1 = firstNum(r[3]); if (g1 !== undefined) metrics.gate1 = g1;
      const rg = firstNum(r[6]); if (rg !== undefined) metrics.resOverGate1 = rg;
      const lofo = firstNum(r[7]); if (lofo !== undefined) metrics.lofo = lofo;
      const ci = cleanCell(r[5]).match(/^\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]$/);
      if (!ci) throw new Error('Expected quoted 95% CI for ' + model);
      const low = Number(ci[1]);
      const high = Number(ci[2]);
      if (!(0 <= low && low <= resolved && resolved <= high && low < high && high <= 100)) {
        throw new Error('Invalid GoodCodeBench 95% CI for ' + model);
      }
      const limit = limits.get(configIds[model]);
      if (limit === undefined || seen.has(model)) throw new Error('Unknown or duplicate GoodCodeBench configuration ' + model);
      seen.add(model);
      metrics.maxOutputTokens = limit;
      rows.push({ model, score: resolved, low, high, metrics });
    }
    const declared = md.match(/Official \*\*(13|16)-model\*\* results on \*\*GoodCodeBench\*\* \(\x60N = 100\x60 tasks[^)]*counts equal percentages/);
    if (!declared || rows.length !== Number(declared[1]) || limits.size !== rows.length) {
      throw new Error('GoodCodeBench model count or task denominator changed');
    }
    return rows;
  },
} satisfies Leaderboard;
