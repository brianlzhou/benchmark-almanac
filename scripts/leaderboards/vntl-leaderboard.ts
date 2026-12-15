// VNTL Leaderboard evaluates LLMs on Japanese-to-English visual novel dialogue translation.
// Reads leaderboard.jsonl directly from the public Hugging Face Dataset repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardW4Snapshot, round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/datasets/lmg-anon/vntl-leaderboard';
const FEED = 'https://huggingface.co/datasets/lmg-anon/vntl-leaderboard/raw/main/leaderboard.jsonl';

interface VntlEntry {
  model: string;
  quant?: string;
  accuracy: number;
  '95% ci (±)'?: number;
  chrf_mean?: number;
}

const board: Leaderboard = {
  benchmark: 'vntl-leaderboard',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Dataset published by lmg-anon with robots.txt permitting raw file reads.',
  stats: {
    chrf: { name: 'chrF mean', unit: '%', better: 'higher', note: 'Mean chrF character n-gram F-score on translated dialogue lines.' },
  },
  aliases: {
    'anthropic/claude-3.5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'anthropic/claude-3.5-sonnet-20240620': 'claude-3-5-sonnet',
    'meta-llama/llama-3.1-405b-instruct': 'llama-3-1-405b',
    'cohere/command-r-plus-08-2024': 'command-r-plus',
    'mistralai/mixtral-8x22b-instruct': 'mixtral-8x22b',
    'google/gemma-2-27b-it': 'gemma-2-27b',
    'qwen/qwq-preview': 'qwq-32b-preview',
    'qwen/qwen-2.5-14b-instruct': 'qwen2-5-14b',
    'mistralai/Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'mistralai/Ministral-8B-Instruct-2410': 'ministral-8b',
    'mistralai/mixtral-8x7b-instruct': 'mixtral-8x7b-instruct-v0-1',
    'cohere/command-r-08-2024': 'c4ai-command-r-08-2024',
    'cohere/command-r': 'command-r-03-2024',
    'cohere/aya-expanse-32b': 'aya-expanse-32b',
    'cohere/aya-expanse-8b': 'aya-expanse-8b',
    'google/gemini-pro': 'gemini-1-0-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await fetchText(FEED);
    const lines = text.trim().split(/\r?\n/).filter(Boolean);
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const r = JSON.parse(line) as VntlEntry;
      if (!r.model || !Number.isFinite(r.accuracy)) continue;

      // Guard bare DeepSeek-V3, Gemini 1.5, Mistral Large/Small; keep base and Apr 2024 Command R+ distinct.
      let model = guardW4Snapshot(r.model);
      if (/^cohere\/command-r-plus$/i.test(model)) model = 'Command R+ (April 2024)';
      if (/^google\/gemma-2-27b$/i.test(model)) model = 'google/gemma-2-27b (base)';
      if (/^qwen\/qwen-2\.5-(?:7|14)b$/i.test(model)) model = `${model} (base)`;

      const score = round(r.accuracy * 100, 2);
      const ci = Number(r['95% ci (±)']);
      const low = Number.isFinite(ci) && ci > 0 ? round((r.accuracy - ci) * 100, 2) : undefined;
      const high = Number.isFinite(ci) && ci > 0 ? round((r.accuracy + ci) * 100, 2) : undefined;

      const metrics: Record<string, number> = {};
      if (typeof r.chrf_mean === 'number' && Number.isFinite(r.chrf_mean)) {
        metrics.chrf = round(r.chrf_mean * 100, 2);
      }
      const quant = (r.quant ?? '').trim();
      const setting = quant && quant !== 'Unknown/Cloud' ? quant : undefined;

      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 50, 'VNTL Leaderboard');
  },
};

export default board;
