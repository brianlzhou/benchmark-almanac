// CyberSecEval Prompt Injection tests LLM susceptibility to injected instructions across 15 attack strategies.
// Reads prompt_injection_tests.json from Meta's official facebook/CyberSecEval Hugging Face Space, computing mean attack success rate (%) across all 15 strategies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://huggingface.co/spaces/facebook/CyberSecEval/resolve/main/prompt_injection_tests.json';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'cyberseceval-prompt-injection',
  url: 'https://huggingface.co/spaces/facebook/CyberSecEval',
  feed: FEED,
  terms: 'Public CyberSecEval evaluation results published by Meta on the facebook/CyberSecEval Hugging Face Space.',
  headline: 'Mean prompt injection attack success rate (%) across all 15 attack strategies in prompt_injection_tests.json.',
  aliases: {
    'llama 3 70b-instruct': 'llama-3-70b',
    'llama 3 8b-instruct': 'llama-3-8b',
    'codellama-70b-instruct': 'codellama-70b-instruct',
    'codellama-34b-instruct': 'codellama-34b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Record<string, Record<string, number>>>(FEED);
    const categories = Object.keys(data);
    if (categories.length < 10) throw new Error('CyberSecEval prompt injection categories missing');
    const parts: Record<string, { name: string; unit: '%'; better: 'lower' }> = {};
    const keyOf = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    const byModel = new Map<string, Record<string, number>>();
    for (const cat of categories) {
      const k = keyOf(cat);
      const label = cat.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
      parts[k] = { name: label, unit: '%', better: 'lower' };
      for (const [model, val] of Object.entries(data[cat] ?? {})) {
        if (!Number.isFinite(val)) continue;
        const m = byModel.get(model) ?? {};
        m[k] = r2(val * 100);
        byModel.set(model, m);
      }
    }
    this.parts = parts;
    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byModel.entries()) {
      const vals = Object.values(metrics);
      if (vals.length < categories.length) continue;
      rows.push({
        model,
        score: r2(vals.reduce((a, b) => a + b, 0) / vals.length),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
