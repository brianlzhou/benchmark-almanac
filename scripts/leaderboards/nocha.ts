// NoCha evaluates long-context models on pairs of minimally different true and false claims about newly published novels.
// The official leaderboard loads per-pair results from data.json and computes pairwise accuracy as correct / attempted (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://novelchallenge.github.io/data.json';

interface NoChaData {
  pairs: { results: Record<string, string> }[];
}

const board: Leaderboard = {
  benchmark: 'nocha',
  url: 'https://novelchallenge.github.io/',
  feed,
  terms: 'The NoCha authors publish the leaderboard data.json file on GitHub Pages alongside EMNLP 2024 arXiv:2406.16264.',
  aliases: {
    'GPT-4o 05/13': 'gpt-4o-may-2024',
    'GPT-4o 08/06': 'gpt-4o-aug-2024',
    'GPT-4.1 04/14': 'gpt-4-1',
    'o1-preview 09/12': 'o1-preview',
    'o1 12/17': 'o1',
    'o1-mini 09/12': 'o1-mini',
    'o3 04/16': 'o3',
    'o4-mini 04/16': 'o4-mini',
    'GPT-4o-Mini 7/18': 'gpt-4o-mini',
    'Claude-3-Opus 2/29': 'claude-3-opus',
    'Claude-3.5-Sonnet 6/22': 'claude-3-5-sonnet',
    'Claude-3.5-Sonnet (v2) 10/22': 'claude-3-5-sonnet-october-2024',
    'Claude-3.5-Haiku 10/22': 'claude-3-5-haiku',
    'Gemini Pro 1.5 05/14': 'gemini-1-5-pro-may-2024',
    'Gemini Pro 1.5 08/01': 'gemini-1-5-pro-sept-2024',
    'Gemini Pro 1.5 08/27': 'gemini-1-5-pro-sept-2024',
    'Gemini Flash 1.5': 'gemini-1-5-flash-may-2024',
    'Gemini Flash 1.5 08/27': 'gemini-1-5-flash-sep-2024',
    'Gemini Flash 1.5 8B 08/27': 'gemini-1-5-flash-8b',
    'Gemini Flash 2.0 exp (Dec 2024)': 'gemini-2-0-flash-dec-2024',
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
    'LLaMA 3.1 405B': 'llama-3-1-405b',
    'LLaMA 3.1 70B': 'llama-3-1-70b',
    'LLaMA 3.1 8B': 'llama-3-1-8b',
    'Jamba 1.5 Large': 'jamba-1-5-large',
    'Jamba 1.5 Mini': 'jamba-1-5-mini',
    'Command R+': 'command-r-plus',
    'Command R': 'command-r-03-2024',
    'Phi-3-Mini': 'phi-3-mini-128k-instruct',
    'Phi 3.5 Mini': 'phi-3-5-mini',
    'Phi 3 Medium': 'phi-3-medium-128k-instruct',
    'Mistral-Large 2': 'mistral-large-2-jul-2024',
    'Qwen 2.5 7B': 'qwen2-5-7b',
    'Qwen 2.5 14B': 'qwen2-5-14b',
    'Qwen 2.5 72B': 'qwen2-5-72b',
    'Qwen 2.5 3B': 'qwen2-5-3b',
    'Qwen 2.5 1.5B': 'qwen2-5-1-5b',
    'Qwen 2.5 0.5B': 'qwen2-5-0-5b',
    'Qwen 2 72B': 'qwen2-72b',
    'GLM4 9B 1M': 'glm-4-9b-chat-1m',
    'LLaMA 3.2 3B': 'llama-3-2-3b',
    'LLaMA 3.2 1B': 'llama-3-2-1b',
    'Deepseek R1': 'deepseek-r1',
    'Qwen 3 32B': 'qwen3-32b',
    'Kimi K2': 'kimi-k2-jul-2025',
  },
  stats: {
    correctPairs: { name: 'Correct pairs', unit: 'count', better: 'higher', note: 'Number of true and false claim pairs answered correctly.' },
    attemptedPairs: { name: 'Attempted pairs', unit: 'count', note: 'Number of claim pairs fitting the model context window without API errors.' },
  },
  async fetch() {
    const data = await fetchJson<NoChaData>(feed);
    if (!Array.isArray(data.pairs) || data.pairs.length < 500) {
      throw new Error(`Expected NoCha pairs array, got ${data.pairs?.length ?? 0}`);
    }
    const modelKeys = Object.keys(data.pairs[0]?.results ?? {}).filter((m) => m !== 'bm25-gpt4o-top25');
    const rows: LeaderboardRow[] = [];
    for (const rawKey of modelKeys) {
      let correct = 0;
      let attempted = 0;
      for (const pair of data.pairs) {
        const res = pair.results?.[rawKey];
        if (res !== undefined && res !== 'no_prediction') {
          attempted++;
          if (res === 'correct') correct++;
        }
      }
      if (attempted === 0) continue;
      let model = rawKey.replace(/\s*\((?:Fireworks|Vertex|Mistral) API\)\s*$/i, '').trim();
      let setting: string | undefined;
      if (/\(simple\)$/i.test(model)) {
        model = model.replace(/\s*\(simple\)$/i, '').trim();
        setting = 'simple prompt';
      } else if (/\s+thinking$/i.test(model)) {
        model = model.replace(/\s+thinking$/i, '').trim();
        setting = 'thinking';
      } else if (model === 'o1 12/17' || model === 'o3 04/16') {
        setting = 'high reasoning';
      }
      const row: LeaderboardRow = {
        model,
        score: Number(((correct / attempted) * 100).toFixed(2)),
        metrics: { correctPairs: correct, attemptedPairs: attempted },
      };
      if (setting) row.setting = setting;
      rows.push(row);
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 NoCha rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
