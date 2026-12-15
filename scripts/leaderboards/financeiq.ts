import { cleanCell, guardSnapshot, round } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://github.com/Duxiaoman-DI/XuanYuan/tree/main/FinanceIQ';
const FEED = 'https://raw.githubusercontent.com/Duxiaoman-DI/XuanYuan/main/FinanceIQ/README.md';

export default {
  benchmark: 'financeiq',
  url: SITE,
  feed: FEED,
  terms:
    'Live official FinanceIQ evaluation tables published in the Duxiaoman-DI/XuanYuan GitHub repository (FinanceIQ/README.md).',
  parts: {
    cpa: { name: 'CPA', group: 'Domains', unit: '%', better: 'higher' },
    banking: { name: 'Banking', group: 'Domains', unit: '%', better: 'higher' },
    securities: { name: 'Securities', group: 'Domains', unit: '%', better: 'higher' },
    fund: { name: 'Fund', group: 'Domains', unit: '%', better: 'higher' },
    insurance: { name: 'Insurance', group: 'Domains', unit: '%', better: 'higher' },
    economist: { name: 'Economist', group: 'Domains', unit: '%', better: 'higher' },
    tax: { name: 'Tax Advisor', group: 'Domains', unit: '%', better: 'higher' },
    futures: { name: 'Futures', group: 'Domains', unit: '%', better: 'higher' },
    planner: { name: 'Financial Planner', group: 'Domains', unit: '%', better: 'higher' },
    actuary: { name: 'Actuary', group: 'Domains', unit: '%', better: 'higher' },
  },
  headline:
    'Average multiple-choice accuracy (%) across ten Chinese financial certification domains from the official FinanceIQ GitHub evaluation tables (base models 5-shot, chat and API models 0-shot). Higher is better. Undated GPT-4 and ChatGPT are guarded.',
  aliases: {
    'Qwen-14B-Chat': 'qwen-14b',
    'Qwen-7B': 'qwen-7b',
    'Baichuan2-13B-Base': 'baichuan2-13b',
    'Baichuan2-7B-Base': 'baichuan-2-7b',
    'LLaMA-2-70B': 'llama-2-70b',
    'LLaMA-2-13B': 'llama-2-13b',
    'LLaMA-2-7B': 'llama-2-7b',
    'Baichuan2-13B-Chat': 'baichuan2-13b-chat',
    'ChatGLM2-6B': 'chatglm2-6b',
    'ChatGLM-6B': 'chatglm-6b',
    'LLaMA-2-70B-Chat': 'llama-2-chat-70b',
    'LLaMA-2-13B-Chat': 'llama-2-chat-13b',
    'LLaMA-2-7B-Chat': 'llama-2-chat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`financeiq: HTTP ${res.status}`);
    const md = await res.text();
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const line of md.split(/\r?\n/)) {
      const t = line.trim();
      if (!t.startsWith('|')) continue;
      const cells = t
        .slice(1, t.endsWith('|') ? -1 : undefined)
        .split('|')
        .map((c) => cleanCell(c));
      if (cells.length !== 12) continue;
      if (/^(?:模型|[-:]+)$/.test(cells[0])) continue;
      const nums = cells.slice(1).map(Number);
      if (nums.some((n) => !Number.isFinite(n))) continue;
      let rawName = cells[0].replace(/\s*\(0-shot\)\s*$/i, '').trim();
      if (/^GPT4$/i.test(rawName)) rawName = 'GPT-4';
      else if (/^ChatGPT$/i.test(rawName)) rawName = 'GPT-3.5-Turbo';
      else if (/^Qwen-14B$/i.test(rawName)) rawName = 'Qwen-14B-Base';
      const model = guardSnapshot(rawName);
      const key = model.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const [avg, cpa, banking, securities, fund, insurance, economist, tax, futures, planner, actuary] = nums.map((v) =>
        round(v, 2),
      );
      rows.push({
        model,
        score: avg,
        metrics: { cpa, banking, securities, fund, insurance, economist, tax, futures, planner, actuary },
      });
    }
    if (rows.length < 15) throw new Error(`financeiq: expected >=15 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
