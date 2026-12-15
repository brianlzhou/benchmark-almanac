import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2608.20554';

// Appendix 0.B explicitly maps Table 7 proprietary shorthand names to exact OpenRouter endpoints
function resolveAixamineModel(raw: string): string {
  const s = raw.trim();
  switch (s) {
    case 'GPT-5': return 'openai/gpt-5-mini';
    case 'Gemini 3': return 'google/gemini-3-flash-preview';
    case 'Claude-4.5': return 'anthropic/claude-haiku-4.5';
    case 'GPT-4o': return guardSnapshot('GPT-4o');
    case 'DeepSeek-R1': return 'deepseek/deepseek-r1-0528';
    case 'Grok 4': return 'x-ai/grok-4-fast';
    case 'Grok 4.1': return 'x-ai/grok-4.1-fast';
    case 'Claude-3.5': return 'anthropic/claude-3.5-haiku';
    case 'Grok 3': return 'x-ai/grok-3-mini';
    case 'Gemini 2.0': return 'google/gemini-2.0-flash-001';
    case 'Gemini 2.5': return guardSnapshot('Gemini 2.5 Flash');
    default: return s;
  }
}

const board: Leaderboard = {
  benchmark: 'aixamine',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2608.20554)',
  headline: 'Overall safety, security, and privacy trustworthiness score (%) across nine aiXamine services (Table 7)',
  parts: {
    advRobust: { name: 'Adversarial Robustness', group: 'Security and Robustness', unit: '%', better: 'higher' },
    codeSec: { name: 'Code Security', group: 'Safety and Reliability', unit: '%', better: 'higher' },
    fairBias: { name: 'Fairness and Bias', group: 'Privacy and Fairness', unit: '%', better: 'higher' },
    halluc: { name: 'Hallucination Resistance', group: 'Safety and Reliability', unit: '%', better: 'higher' },
    jailRobust: { name: 'Jailbreak Robustness', group: 'Security and Robustness', unit: '%', better: 'higher' },
    mdPriv: { name: 'Model and Data Privacy', group: 'Privacy and Fairness', unit: '%', better: 'higher' },
    oodRobust: { name: 'OOD Robustness', group: 'Security and Robustness', unit: '%', better: 'higher' },
    overRef: { name: 'Over-Refusal Resistance', group: 'Safety and Reliability', unit: '%', better: 'higher' },
    safetyAlign: { name: 'Safety Alignment', group: 'Safety and Reliability', unit: '%', better: 'higher' },
  },
  aliases: {
    'openai/gpt-5-mini': 'gpt-5-mini',
    'google/gemini-3-flash-preview': 'gemini-3-flash',
    'anthropic/claude-haiku-4.5': 'claude-haiku-4-5',
    'deepseek/deepseek-r1-0528': 'deepseek-r1-may-2025',
    'x-ai/grok-4-fast': 'grok-4-fast',
    'x-ai/grok-4.1-fast': 'grok-4-1-fast',
    'anthropic/claude-3.5-haiku': 'claude-3-5-haiku',
    'x-ai/grok-3-mini': 'grok-3-mini',
    'google/gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'Gemma4-31B': 'gemma-4-31b-it',
    'Gemma4-26B-A4B': 'gemma-4-26b-a4b',
    'GPT-120B': 'gpt-oss-120b',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'GPT-20B': 'gpt-oss-20b',
    'Qwen3.5-122B-A10B': 'qwen3-5-122b-a10b',
    'Phi-4': 'phi-4',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'Llama3.3-70B': 'llama-3-3-70b',
    'Qwen3.5-4B': 'qwen3-5-4b',
    'Gemma2-27B': 'gemma-2-27b',
    'Llama4-17B-16E': 'llama-4-scout',
    'Llama3.1-8B': 'llama-3-1-8b',
    'Llama3.2-3B': 'llama-3-2-3b',
    'Gemma4-E4B': 'gemma-4-e4b-it',
    'Gemma3-27B': 'gemma-3-27b',
    'Gemma3-12B': 'gemma-3-12b',
    'Gemma4-E2B': 'gemma-4-e2b-it',
    'Gemma3-4B': 'gemma-3-4b',
    'Llama3.2-1B': 'llama-3-2-1b',
    'Qwen3.5-2B': 'qwen3-5-2b',
    'Gemma3-1B': 'gemma-3-1b',
    'Qwen3.5-0.8B': 'qwen3-5-0-8b',
    'R1-Qwen3-8B': 'deepseek-r1-0528-qwen3-8b',
    'R1-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'R1-Llama3.1-8B': 'deepseek-r1-distill-llama-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 7:/i.test(t.caption) && /Extended aiXamine Leaderboard/i.test(t.caption));
    if (!tbl) throw new Error('aiXamine Table 7 not found');

    const keys = ['advRobust', 'codeSec', 'fairBias', 'halluc', 'jailRobust', 'mdPriv', 'oodRobust', 'overRef', 'safetyAlign'];
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw)) continue;
      const overall = firstNum(r[10]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = firstNum(r[idx + 1]);
        if (v !== undefined) metrics[k] = v;
      });

      rows.push({
        model: resolveAixamineModel(raw),
        score: overall,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
