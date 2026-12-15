import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://agentcoma.github.io';

export default {
  benchmark: 'agentcoma',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper leaderboard table published on the official AgentCoMa project website (agentcoma.github.io).',
  headline: 'Compositional reasoning exact-answer accuracy (%) on AgentCoMa from the official project page, with isolated single-step accuracy and composition gap in stats.',
  aliases: {
    'Phi4 Mini 3.8B IT': 'phi-4-mini',
    'Llama3.1 8B Instruct': 'llama-3-1-8b',
    'Qwen3 14B': 'qwen3-14b',
    'Phi3.5 MoE 42B IT': 'phi-3-5-moe',
    'Llama3.3 70B Instruct': 'llama-3-3-70b-instruct',
    'DeepSeekR1 8B': 'deepseek-r1-distill-llama-8b',
    'Phi4 Reasoning 14.7B': 'phi-4-reasoning',
    'DeepSeekR1 32B': 'deepseek-r1-distill-qwen-32b',
    'QVQ 72B': 'qvq-72b-preview',
  },
  stats: {
    allStepsCorrect: { name: 'Isolated single-step accuracy', unit: '%', better: 'higher' },
    compositionGap: { name: 'Composition gap', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => /Base model/i.test(t[0]?.[1] ?? '') && /Composition/i.test(t[0]?.[3] ?? ''),
    );
    if (!tbl) throw new Error('agentcoma: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const paper = (r[0] ?? '').trim();
      const model = (r[1] ?? '').trim();
      if (!model || /Another Paper Title/i.test(paper)) continue;
      const allSteps = num(r[2]);
      const comp = num(r[3]);
      const gap = num(r[4]);
      if (comp === undefined) continue;
      const metrics: Record<string, number> = {};
      if (allSteps !== undefined) metrics.allStepsCorrect = allSteps;
      if (gap !== undefined) metrics.compositionGap = gap;
      rows.push({ model, score: comp, metrics });
    }
    if (rows.length < 10) throw new Error(`agentcoma: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
