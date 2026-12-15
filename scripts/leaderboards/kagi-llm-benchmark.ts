// Kagi LLM Benchmarking Project: 116 unpublished offline tasks spanning reasoning, coding, instruction following,
// multilingual prompts, and noisy context. Reads the HTML leaderboard table at help.kagi.com/kagi/ai/llm-benchmark.html.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://help.kagi.com/kagi/ai/llm-benchmark.html';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.-]5[- ]?(?:pro|flash)|gemini[- ]?2[.-]0[- ]?flash|gemini[- ]?2[.-]5[- ]?(?:pro|flash(?:[- ]?lite)?)|claude[- ]?3[.-]5[- ]?sonnet|deepseek[- ]?(?:chat[- ]?)?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2|deepseek[- ]?v4[- ]?(?:pro|flash))$/i;

const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const board: Leaderboard = {
  benchmark: 'kagi-llm-benchmark',
  url: PAGE,
  feed: PAGE,
  terms: 'Public documentation table published by Kagi at help.kagi.com/kagi/ai/llm-benchmark.html. No robots.txt restrictions apply.',
  costPer: 'run',
  aliases: {
    'claude-5-fable': 'claude-fable-5',
    'deepseek chat v3.1': 'deepseek-v3-1',
  },
  stats: {
    timePerTask: { name: 'Time per task', unit: 'seconds', better: 'lower' },
    totalTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower' },
    tps: { name: 'Throughput', unit: 'tokens/s', better: 'higher' },
  },
  chart: {
    title: 'Accuracy vs. benchmark run cost',
    x: { key: 'cost', label: 'Run cost', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
    note: 'Accuracy across the 116 Kagi offline tasks against total API cost for the full benchmark run.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tables = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const target = tables.find((t) => /%accuracy/i.test(t) && /Cost\(\$\)/i.test(t));
    if (!target) throw new Error('Kagi LLM benchmark table not found');
    const rows: LeaderboardRow[] = [];
    const seenKeys = new Map<string, number>();
    for (const tr of target.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => strip(c[1]));
      if (cells.length < 6 || /^model$/i.test(cells[0])) continue;
      const rawName = cells[0];
      const score = Number(cells[1]);
      if (!rawName || !Number.isFinite(score)) continue;
      const thinkingMatch = rawName.match(/^(.+?)-thinking$/i);
      const baseName = (thinkingMatch ? thinkingMatch[1] : rawName).trim();
      let setting = thinkingMatch ? 'thinking' : undefined;
      const provider = cells[6]?.trim() || '';
      const bare = baseName.includes('/') ? baseName.slice(baseName.indexOf('/') + 1) : baseName;
      let model = baseName;
      if (/^qwen-plus-2025-07-28$/i.test(bare)) {
        model = `${baseName} (jul-2025)`;
      } else if (UNDATED_FAMILY.test(bare)) {
        model = `${baseName} (snapshot unspecified)`;
      }
      // Disambiguate repeated entries (e.g. qwen3-max vs qwen/qwen3-max, duplicate minimax/minimax-01) using provider/index.
      const normKey = `${bare.toLowerCase()}||${setting ?? ''}`;
      const seenCount = seenKeys.get(normKey) ?? 0;
      seenKeys.set(normKey, seenCount + 1);
      if (seenCount > 0) {
        const suffix = provider ? `${provider} #${seenCount + 1}` : `run ${seenCount + 1}`;
        setting = setting ? `${setting}, ${suffix}` : suffix;
      }
      const cost = Number(cells[2]);
      const timePerTask = Number(cells[3]);
      const totalTokens = Number(cells[4]);
      const tps = Number(cells[5]);
      const metrics: Record<string, number> = {};
      if (Number.isFinite(timePerTask) && timePerTask > 0) metrics.timePerTask = timePerTask;
      if (Number.isFinite(totalTokens) && totalTokens > 0) metrics.totalTokens = totalTokens;
      if (Number.isFinite(tps) && tps > 0) metrics.tps = tps;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(Number.isFinite(cost) && cost > 0 ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 50) throw new Error(`Kagi LLM benchmark returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
